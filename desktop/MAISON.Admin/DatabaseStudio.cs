using System.Data;
using System.Text.Json.Nodes;
using MySql.Data.MySqlClient;
namespace Maison.Admin;

public sealed partial class DatabaseClient
{
    private async Task Audit(MySqlConnection connection, MySqlTransaction transaction, string table, string verb, int id, JsonObject? body, CancellationToken token)
    {
        var fields = body == null ? "" : string.Join(", ", body.Select(pair => pair.Key).Where(key => !key.Contains("jelszo")).Take(30));
        await Execute(connection,transaction,"INSERT INTO admin_naplo(admin_id,admin_email,muvelet,tabla,rekord_azonosito,reszletek) VALUES(@p0,@p1,@p2,@p3,@p4,@p5)",token,actorId,actorEmail,verb,table,id,"WPF · mezők: " + fields);
    }
    private async Task<JsonNode> StudioDashboard(MySqlConnection connection, CancellationToken token)
    {
        using var transaction=connection.BeginTransaction(IsolationLevel.RepeatableRead);
        await Authorize(connection,transaction,token);
        var rows=await Query(connection,transaction,@"SELECT
          (SELECT COUNT(*) FROM demo_rendelesek WHERE allapot='beerkezett') uj_rendelesek,
          (SELECT COUNT(*) FROM kapcsolat_uzenetek WHERE valasz IS NULL) megvalaszolatlan,
          (SELECT COUNT(*) FROM foglalasi_tetelek f JOIN demo_rendelesek r ON r.id=f.rendeles_id WHERE r.allapot<>'lemondva' AND f.tavozas>UTC_DATE()) aktiv_foglalasok,
          (SELECT COALESCE(SUM(osszeg),0) FROM demo_rendelesek WHERE allapot<>'lemondva') demo_osszeg",token);
        var snapshot=rows[0]!.DeepClone().AsObject();
        var orders=await Query(connection,transaction,"SELECT tetelek_json FROM demo_rendelesek WHERE allapot<>'lemondva' ORDER BY id DESC LIMIT 2000",token);
        var counts=new Dictionary<string,int>();
        foreach(var order in orders)
        {
            try { if(JsonNode.Parse(order!["tetelek_json"]!.ToString()) is JsonArray items)
                foreach(var item in items) {var name=item?["nev"]?.ToString()??"Saját élmény";counts[name]=counts.GetValueOrDefault(name)+1;}
            } catch(System.Text.Json.JsonException) { }
        }
        snapshot["nepszeru"]=new JsonArray(counts.OrderByDescending(pair=>pair.Value).ThenBy(pair=>pair.Key).Take(5).Select(pair=>(JsonNode)new JsonObject { ["nev"]=pair.Key,["db"]=pair.Value }).ToArray());
        snapshot["naplo"]=await Query(connection,transaction,"SELECT admin_email,muvelet,tabla,rekord_azonosito,letrehozva FROM admin_naplo ORDER BY id DESC LIMIT 5",token);
        transaction.Commit();return snapshot;
    }
}
