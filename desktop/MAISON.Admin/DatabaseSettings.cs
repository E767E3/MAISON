using System.IO;
using System.Net;
using MySql.Data.MySqlClient;
namespace Maison.Admin;

public static class DatabaseSettings
{
    // A helyi db.env nem kerül a letölthető programcsomagba.
    public static string Load(string file)
    {
        if (!File.Exists(file)) throw new InvalidOperationException("Hiányzik a db.env. Másold le a db.env.example fájlt db.env néven a program mellé, majd állítsd be a XAMPP adatait.");
        var values = new Dictionary<string, string>(StringComparer.Ordinal);
        foreach (var raw in File.ReadAllLines(file))
        {
            var line = raw.Trim();
            if (line.Length == 0 || line.StartsWith('#')) continue;
            var split = line.IndexOf('=');
            if (split < 1) continue;
            values[line[..split].Trim()] = line[(split + 1)..].Trim().Trim('"', '\'');
        }
        string Get(string key, string fallback) => values.GetValueOrDefault(key, fallback);
        var host = Get("DB_HOST", "127.0.0.1");
        if (host != "localhost" && (!IPAddress.TryParse(host, out var address) || !IPAddress.IsLoopback(address)))
            throw new InvalidOperationException("Ez a kiadás helyi XAMPP adatbázishoz készült: localhost vagy loopback cím használható.");
        if (!uint.TryParse(Get("DB_PORT", "3306"), out var port) || port < 1 || port > 65535)
            throw new InvalidOperationException("A DB_PORT értéke 1 és 65535 közötti szám legyen.");
        return new MySqlConnectionStringBuilder {
            Server = host, Port = port, Database = Get("DB_NAME", "maison_projekt"),
            UserID = Get("DB_USER", "root"), Password = Get("DB_PASSWORD", ""),
            CharacterSet = "utf8mb4", Pooling = true, MaximumPoolSize = 10,
            ConnectionTimeout = 5, DefaultCommandTimeout = 15, SslMode = MySqlSslMode.Preferred,
            AllowUserVariables = false, ConvertZeroDateTime = true
        }.ConnectionString;
    }
}
