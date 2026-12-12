using System.Data;
using System.Net.Http;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using MySql.Data.MySqlClient;
namespace Maison.Admin;

// Közvetlen ADO.NET kapcsolat: MySqlConnection, MySqlCommand, MySqlDataReader.
// A nézet korábbi műveletazonosítóit megtartjuk; HTTP-kérés itt nem történik.
public sealed partial class DatabaseClient : IDisposable
{
    private readonly string connectionString;
    private string? sessionHash;
    private int? actorId;
    private string actorEmail = "";
    private static readonly string[] Tables = { "ingatlanok", "autok", "ruhak", "ekszerek", "csomagok", "erdeklodesek", "demo_rendelesek", "kapcsolat_uzenetek", "admin_naplo" };
    public DatabaseClient(string connectionString) => this.connectionString = connectionString;

    private static MySqlCommand Command(MySqlConnection connection, MySqlTransaction? transaction, string sql, params object?[] values)
    {
        var command = new MySqlCommand(sql, connection, transaction);
        for (var i = 0; i < values.Length; i++) command.Parameters.AddWithValue("@p" + i, values[i] ?? DBNull.Value);
        return command;
    }
    private static async Task<JsonArray> Query(MySqlConnection connection, MySqlTransaction? transaction, string sql, CancellationToken token, params object?[] values)
    {
        using var command = Command(connection, transaction, sql, values);
        using var reader = await command.ExecuteReaderAsync(token).ConfigureAwait(false);
        var rows = new JsonArray();
        while (await reader.ReadAsync(token).ConfigureAwait(false))
        {
            var row = new JsonObject();
            for (var i = 0; i < reader.FieldCount; i++)
            {
                var value = reader.IsDBNull(i) ? null : reader.GetValue(i);
                row[reader.GetName(i)] = value switch {
                    null => null,
                    DateTime date => JsonValue.Create(date.ToString("yyyy-MM-dd HH:mm:ss")),
                    sbyte or byte or short or ushort or int => JsonValue.Create(Convert.ToInt32(value)),
                    long or uint or ulong => JsonValue.Create(Convert.ToInt64(value)),
                    decimal or double or float => JsonValue.Create(Convert.ToDecimal(value)),
                    _ => JsonValue.Create(Convert.ToString(value))
                };
            }
            rows.Add(row);
        }
        return rows;
    }
    private static async Task<long> Execute(MySqlConnection connection, MySqlTransaction? transaction, string sql, CancellationToken token, params object?[] values)
    {
        using var command = Command(connection, transaction, sql, values);
        await command.ExecuteNonQueryAsync(token).ConfigureAwait(false);
        return command.LastInsertedId;
    }
    private async Task Authorize(MySqlConnection connection, MySqlTransaction transaction, CancellationToken token)
    {
        if (sessionHash == null) throw new InvalidOperationException("Jelentkezz be adminisztrátorként.");
        var rows = await Query(connection, transaction,
            "SELECT f.id FROM munkamenetek m JOIN felhasznalok f ON f.id=m.felhasznalo_id WHERE m.token_hash=@p0 AND m.lejar>UTC_TIMESTAMP() AND f.szerep='admin' FOR UPDATE", token, sessionHash);
        if (rows.Count != 1) throw new InvalidOperationException("A munkamenet lejárt, vagy az adminjog megszűnt. Jelentkezz be újra.");
    }
    private async Task<JsonNode> Login(MySqlConnection connection, JsonObject body, CancellationToken token)
    {
        if (sessionHash != null) throw new InvalidOperationException("Előbb jelentkezz ki.");
        var email = body["email"]?.ToString().Trim().ToLowerInvariant() ?? "";
        var password = body["jelszo"]?.ToString() ?? "";
        if (email.Length > 150 || password.Length == 0 || Encoding.UTF8.GetByteCount(password) > 72)
            throw new InvalidOperationException("Hibás e-mail vagy jelszó.");
        var rows = await Query(connection, null, "SELECT id,nev,email,szerep,jelszo_hash FROM felhasznalok WHERE email=@p0", token, email);
        var user = rows.FirstOrDefault();
        var hash = user?["jelszo_hash"]?.ToString() ?? "";
        if (hash.Contains(':')) throw new InvalidOperationException("Régi jelszóformátum. Lépj be egyszer a weboldalon a bcrypt-átálláshoz, vagy használd az npm run password parancsot.");
        var valid = false;
        if (Regex.IsMatch(hash, @"^\$2[aby]\$\d{2}\$"))
            valid = await Task.Run(() => BCrypt.Net.BCrypt.Verify(password, hash), token).ConfigureAwait(false);
        if (!valid || user?["szerep"]?.ToString() != "admin")
            throw new InvalidOperationException("Hibás belépési adatok vagy hiányzó adminjog.");
        using var transaction = connection.BeginTransaction();
        var current = await Query(connection, transaction, "SELECT id FROM felhasznalok WHERE id=@p0 AND szerep='admin' AND jelszo_hash=@p1 FOR UPDATE", token, user!["id"]!.GetValue<int>(), hash);
        if (current.Count != 1) throw new InvalidOperationException("A fiók közben megváltozott. Próbáld újra a belépést.");
        var rawToken = RandomNumberGenerator.GetBytes(32);
        var nextHash = Convert.ToHexString(SHA256.HashData(rawToken)).ToLowerInvariant();
        await Execute(connection, transaction, "INSERT INTO munkamenetek(token_hash,felhasznalo_id,lejar) VALUES(@p0,@p1,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 8 HOUR))", token, nextHash, user["id"]!.GetValue<int>());
        transaction.Commit(); sessionHash = nextHash; actorId=user["id"]!.GetValue<int>(); actorEmail=user["email"]!.ToString();
        user.AsObject().Remove("jelszo_hash");
        return user;
    }
    public async Task<JsonNode?> CallAsync(string route, HttpMethod? method = null, JsonObject? body = null, CancellationToken token = default)
    {
        using var connection = new MySqlConnection(connectionString);
        await connection.OpenAsync(token).ConfigureAwait(false);
        var verb = (method ?? HttpMethod.Get).Method;
        if (route == "api/bejelentkezes" && verb == "POST") return await Login(connection, body ?? new(), token);
        if (route == "api/studio/dashboard" && verb == "GET") return await StudioDashboard(connection, token);
        if (route == "api/kijelentkezes" && verb == "POST")
        {
            var oldHash = sessionHash; sessionHash = null;
            if (oldHash != null) await Execute(connection, null, "DELETE FROM munkamenetek WHERE token_hash=@p0", token, oldHash);
            return null;
        }
        var parts = route.Split('/');
        var table = parts.Length >= 3 ? parts[2].Replace('-', '_') : "";
        if (parts.Length is < 3 or > 4 || parts[0] != "api" || parts[1] != "kezelo" || !Tables.Contains(table))
            throw new InvalidOperationException("Ismeretlen adatbázis-művelet.");
        var id = 0;
        if (parts.Length == 4 && (!int.TryParse(parts[3], out id) || id < 1)) throw new InvalidOperationException("Hibás rekordazonosító.");
        using var transaction = connection.BeginTransaction(IsolationLevel.ReadCommitted);
        try
        {
            await Authorize(connection, transaction, token);
            if (verb == "GET")
            {
                var sql = table == "csomagok"
                    ? "SELECT c.*,i.kep,i.kepek_json,i.nev AS ingatlan_nev,a.nev AS auto_nev,r.nev AS ruha_nev,e.nev AS ekszer_nev FROM csomagok c JOIN ingatlanok i ON i.id=c.ingatlan_id JOIN autok a ON a.id=c.auto_id JOIN ruhak r ON r.id=c.ruha_id JOIN ekszerek e ON e.id=c.ekszer_id"
                    : "SELECT * FROM `" + table + "`";
                sql += id > 0 ? " WHERE " + (table == "csomagok" ? "c." : "") + "id=@p0" : " ORDER BY " + (table == "csomagok" ? "c." : "") + "id" + (table is "erdeklodesek" or "demo_rendelesek" or "kapcsolat_uzenetek" or "admin_naplo" ? " DESC LIMIT 200" : "");
                var rows = await Query(connection, transaction, sql, token, id > 0 ? new object?[] { id } : Array.Empty<object?>());
                transaction.Commit();
                return id > 0 ? rows.FirstOrDefault()?.DeepClone() : rows;
            }
            if (verb == "PUT" && id > 0 && table == "kapcsolat_uzenetek")
            {
                var answer = body?["valasz"]?.ToString().Trim() ?? "";
                if (body?.Count != 1 || answer.Length < 2 || answer.Length > 4000) throw new InvalidOperationException("A válasz 2–4000 karakter legyen.");
                var exists = await Query(connection, transaction, "SELECT id FROM kapcsolat_uzenetek WHERE id=@p0 FOR UPDATE", token, id);
                if (exists.Count != 1) throw new InvalidOperationException("Az üzenet már nem található.");
                await Execute(connection, transaction, "UPDATE kapcsolat_uzenetek SET valasz=@p0,valasz_datum=UTC_TIMESTAMP() WHERE id=@p1", token, answer, id);
                await Audit(connection,transaction,table,verb,id,body,token);
                transaction.Commit(); return new JsonObject { ["id"] = id };
            }
            if (verb == "PUT" && id > 0 && table == "demo_rendelesek")
            {
                var state = body?["allapot"]?.ToString() ?? "";
                if (body?.Count != 1 || !new[] { "egyeztetes", "jovahagyva", "lemondva" }.Contains(state)) throw new InvalidOperationException("Érvénytelen rendelési állapot.");
                var existing = await Query(connection, transaction, "SELECT allapot FROM demo_rendelesek WHERE id=@p0 FOR UPDATE", token, id);
                if (existing.Count != 1) throw new InvalidOperationException("A rendelés már nem található.");
                var current = existing[0]!["allapot"]!.ToString();
                if (current == "lemondva" || (current == "jovahagyva" && state != "lemondva")) throw new InvalidOperationException("Ez az állapotváltás nem engedélyezett.");
                await Execute(connection, transaction, "UPDATE demo_rendelesek SET allapot=@p0,allapot_datum=UTC_TIMESTAMP() WHERE id=@p1", token, state, id);
                await Audit(connection,transaction,table,verb,id,body,token);
                transaction.Commit(); return new JsonObject { ["id"] = id };
            }
            if (table is "erdeklodesek" or "demo_rendelesek" or "kapcsolat_uzenetek" or "admin_naplo") throw new InvalidOperationException("Ez a művelet a mentett kéréseknél nem engedélyezett.");
            if (verb == "DELETE" && id > 0)
            {
                await Execute(connection, transaction, "DELETE FROM `" + table + "` WHERE id=@p0", token, id);
                await Audit(connection,transaction,table,verb,id,null,token);
                transaction.Commit(); return null;
            }
            if ((verb != "POST" || id != 0) && (verb != "PUT" || id < 1)) throw new InvalidOperationException("Nem támogatott művelet.");
            var data = body?.DeepClone().AsObject() ?? throw new InvalidOperationException("Hiányzó adatok.");
            var columns = CatalogValidation.Validate(table, data);
            if (id > 0)
            {
                var exists = await Query(connection, transaction, "SELECT id FROM `" + table + "` WHERE id=@p0 FOR UPDATE", token, id);
                if (exists.Count == 0) throw new InvalidOperationException("A tétel már nem található. Frissítsd a listát.");
            }
            var values = columns.Select(key => CatalogValidation.SqlValue(data[key])).ToList();
            var statement = id == 0
                ? "INSERT INTO `" + table + "` (`" + string.Join("`,`", columns) + "`) VALUES(" + string.Join(',', columns.Select((_, i) => "@p" + i)) + ")"
                : "UPDATE `" + table + "` SET " + string.Join(',', columns.Select((key, i) => "`" + key + "`=@p" + i)) + " WHERE id=@p" + columns.Length;
            if (id > 0) values.Add(id);
            var inserted = await Execute(connection, transaction, statement, token, values.ToArray());
            await Audit(connection,transaction,table,verb,id > 0 ? id : checked((int)inserted),data,token);
            transaction.Commit(); return new JsonObject { ["id"] = id > 0 ? id : checked((int)inserted) };
        }
        catch (MySqlException ex) when (ex.Number is 1062 or 1451 or 1452)
        {
            throw new InvalidOperationException(ex.Number == 1062 ? "Ez a rövid név már foglalt." : ex.Number == 1451 ? "Más rekord hivatkozik a tételre. Állítsd inkább inaktívra." : "Egy kiválasztott összetevő már nem létezik.");
        }
        // A Dispose rollbackel, ha a tranzakció nem lett véglegesítve.
    }
    public void Dispose() => sessionHash = null;
}
