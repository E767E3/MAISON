using Maison.Admin;
using MySql.Data.MySqlClient;
using System.Net.Http;
using System.Text.Json.Nodes;

// Kizárólag erre a célra létrehozott tesztadatbázison futtasd.
if (args.Length != 3) throw new Exception("Használat: <db.env> <teszt-admin-email> <teszt-admin-jelszó>");
var connectionString = DatabaseSettings.Load(args[0]);
using var database = new DatabaseClient(connectionString);
var checks = 0;
void Check(bool valid, string message) { if (!valid) throw new Exception(message); Console.WriteLine($"OK {++checks}: {message}"); }
async Task Reject(Func<Task> action, string message) { try { await action(); } catch (InvalidOperationException) { Check(true,message); return; } throw new Exception("Elfogadott hibás művelet: " + message); }
await Reject(async () => await database.CallAsync("api/kezelo/ruhak"), "Belépés nélküli olvasás tiltva");
await Reject(async () => await database.CallAsync("api/studio/dashboard"), "Vezérlőpult belépés nélkül tiltott");
await Reject(async () => await database.CallAsync("api/bejelentkezes",HttpMethod.Post,new(){["email"]=args[1],["jelszo"]="hibas"}),"Hibás bcrypt jelszó elutasítva");
var user=await database.CallAsync("api/bejelentkezes",HttpMethod.Post,new(){["email"]=args[1],["jelszo"]=args[2]});
Check(user?["szerep"]?.ToString()=="admin" && user?["jelszo_hash"]==null,"Node bcrypt jelszóval közvetlen MySql.Data belépés");
var dashboard=await database.CallAsync("api/studio/dashboard");
Check(dashboard?["uj_rendelesek"]!=null && dashboard?["megvalaszolatlan"]!=null && dashboard?["nepszeru"] is JsonArray,"WPF vezérlőpult összesítései olvashatók");
var amenityBody=new JsonObject{["nev"]="Felszereltségi teszt",["helyszin"]="BUDAPEST",["ferohely"]=4,["kategoria"]="essential",["ar"]=45000,["leiras"]="Bemutató ingatlan",["leiras_en"]="Demo property",["aktiv"]=1,["kep"]="https://images.example.test/property.jpg",["kepek"]=new JsonArray(),["medence"]=1,["terasz"]=0,["garazs"]=1};
var amenityResult=await database.CallAsync("api/kezelo/ingatlanok",HttpMethod.Post,amenityBody);var amenityId=amenityResult!["id"]!.GetValue<int>();
try {
 var amenityRow=await database.CallAsync("api/kezelo/ingatlanok/"+amenityId);
 Check(amenityRow!["medence"]!.ToString()=="1" && amenityRow["terasz"]!.ToString()=="0" && amenityRow["garazs"]!.ToString()=="1","WPF felszereltség adatbázisba mentve");
 amenityBody["terasz"]=1;await database.CallAsync("api/kezelo/ingatlanok/"+amenityId,HttpMethod.Put,amenityBody);
 Check((await database.CallAsync("api/kezelo/ingatlanok/"+amenityId))!["terasz"]!.ToString()=="1","WPF felszereltség szerkeszthető");
 amenityBody["garazs"]=2;await Reject(async()=>await database.CallAsync("api/kezelo/ingatlanok/"+amenityId,HttpMethod.Put,amenityBody),"WPF hibás felszereltség tiltott");
} finally {await database.CallAsync("api/kezelo/ingatlanok/"+amenityId,HttpMethod.Delete);}
var rows=(JsonArray)(await database.CallAsync("api/kezelo/ruhak"))!;
Check(rows.Count>=24,"Bővített ruhakínálat olvasható");
Check(((JsonArray)(await database.CallAsync("api/kezelo/csomagok"))!).Count==12,"Kapcsolt csomaglista és képmezők olvashatók");
using(var messageConnection=new MySqlConnection(connectionString)) {
 await messageConnection.OpenAsync();
 using var insertMessage=new MySqlCommand("INSERT INTO kapcsolat_uzenetek(nev,email,targy,uzenet) VALUES('WPF teszt','wpf34@example.test','Kapcsolati próba','Magyar ékezetes üzenet a kapcsolatfelvételi űrlapról.')",messageConnection);
 await insertMessage.ExecuteNonQueryAsync();var messageId=insertMessage.LastInsertedId;
 try {
  var messages=(JsonArray)(await database.CallAsync("api/kezelo/kapcsolat-uzenetek"))!;
  Check(messages.Any(row=>row?["id"]?.ToString()==messageId.ToString()),"WPF MySql.Data: kapcsolatüzenet olvasható");
  var message=await database.CallAsync("api/kezelo/kapcsolat-uzenetek/"+messageId);
  Check(message?["targy"]?.ToString()=="Kapcsolati próba" && message?["uzenet"]?.ToString().Contains("ékezetes")==true,"Tárgy és teljes üzenet sértetlen");
  await database.CallAsync("api/kezelo/kapcsolat-uzenetek/"+messageId,HttpMethod.Put,new JsonObject { ["valasz"]="WPF-ből küldött személyes válasz." });
  message=await database.CallAsync("api/kezelo/kapcsolat-uzenetek/"+messageId);
  Check(message?["valasz"]?.ToString()=="WPF-ből küldött személyes válasz." && message?["valasz_datum"]!=null,"Adminválasz és dátuma ténylegesen elmentve");
  await Reject(async()=>await database.CallAsync("api/kezelo/kapcsolat-uzenetek/"+messageId,HttpMethod.Put,new JsonObject { ["valasz"]="" }),"Üres adminválasz elutasítva");
  await Reject(async()=>await database.CallAsync("api/kezelo/kapcsolat-uzenetek/"+messageId,HttpMethod.Delete),"Kapcsolati üzenet törlése tiltott");
 } finally {
  using var deleteMessage=new MySqlCommand("DELETE FROM kapcsolat_uzenetek WHERE id=@id",messageConnection);deleteMessage.Parameters.AddWithValue("@id",messageId);await deleteMessage.ExecuteNonQueryAsync();
 }
}
using(var orderConnection=new MySqlConnection(connectionString)) {
 await orderConnection.OpenAsync();
 using var insertOrder=new MySqlCommand("INSERT INTO demo_rendelesek(felhasznalo_id,nev,email,osszeg,tetelek_json,keres_kulcs) VALUES(@user,'Állapot Teszt','state35@example.test',12345,'[]',@key)",orderConnection);
 insertOrder.Parameters.AddWithValue("@user",user!["id"]!.GetValue<int>());insertOrder.Parameters.AddWithValue("@key",Guid.NewGuid().ToString());await insertOrder.ExecuteNonQueryAsync();var orderId=insertOrder.LastInsertedId;
 try {
  foreach(var state in new[] {"egyeztetes","jovahagyva","lemondva"}) {
   await database.CallAsync("api/kezelo/demo-rendelesek/"+orderId,HttpMethod.Put,new JsonObject { ["allapot"]=state });
   var row=await database.CallAsync("api/kezelo/demo-rendelesek/"+orderId);Check(row?["allapot"]?.ToString()==state,"WPF rendelési állapot: "+state);
  }
  await Reject(async()=>await database.CallAsync("api/kezelo/demo-rendelesek/"+orderId,HttpMethod.Put,new JsonObject { ["allapot"]="jovahagyva" }),"Lemondott rendelés nem nyitható újra");
 } finally {using var deleteOrder=new MySqlCommand("DELETE FROM demo_rendelesek WHERE id=@id",orderConnection);deleteOrder.Parameters.AddWithValue("@id",orderId);await deleteOrder.ExecuteNonQueryAsync();}
}
int? created=null;
var body=new JsonObject { ["nev"]="MySql.Data teszt ' idézőjel",["kategoria"]="signature",["ar"]=12345,["leiras"]="Őrült jó árvíztűrő tükörfúrógép",["kep"]="https://images.example.test/photo.jpg",["kepek"]=new JsonArray("https://images.example.test/photo.jpg","https://images.example.test/second.jpg"),["aktiv"]=1,["nem"]="no" };
try {
 var result=await database.CallAsync("api/kezelo/ruhak",HttpMethod.Post,body);created=result!["id"]!.GetValue<int>();
 var row=await database.CallAsync("api/kezelo/ruhak/"+created);
 Check(row?["nev"]?.ToString()==body["nev"]?.ToString(),"Paraméterezett beszúrás, idézőjel és magyar ékezetek");
 Check(JsonNode.Parse(row!["kepek_json"]!.ToString())!.AsArray().Count==2,"Képlinkek JSON-ként ténylegesen az adatbázisban");
 body["ar"]=23456;await database.CallAsync("api/kezelo/ruhak/"+created,HttpMethod.Put,body);
 row=await database.CallAsync("api/kezelo/ruhak/"+created);Check(long.Parse(row!["ar"]!.ToString())==23456,"Közvetlen UPDATE működik");
 body["leiras_en"]="English catalogue description.";await database.CallAsync("api/kezelo/ruhak/"+created,HttpMethod.Put,body);
 row=await database.CallAsync("api/kezelo/ruhak/"+created);Check(row?["leiras_en"]?.ToString()=="English catalogue description.","WPF angol katalógusleírás mentése");
 var audit=(JsonArray)(await database.CallAsync("api/kezelo/admin-naplo"))!;
 Check(audit.Any(entry=>entry?["admin_email"]?.ToString()==args[1] && entry?["rekord_azonosito"]?.ToString()==created.ToString() && entry?["reszletek"]?.ToString().Contains("ar")==true),"WPF ár- és leírásmódosítás adminnal együtt naplózva");
 await Reject(async()=>await database.CallAsync("api/kezelo/admin-naplo/1",HttpMethod.Delete),"Műveleti napló nem törölhető az adminprogramból");
 body["nem"]="tiltott";await Reject(async()=>await database.CallAsync("api/kezelo/ruhak/"+created,HttpMethod.Put,body),"Hibás kollekció elutasítva");body["nem"]="no";
 body["kep"]="file:///C:/test.jpg";await Reject(async()=>await database.CallAsync("api/kezelo/ruhak/"+created,HttpMethod.Put,body),"Helyi képútvonal elutasítva");
 await Reject(async()=>await database.CallAsync("api/kezelo/felhasznalok"),"Nem engedélyezett SQL-tábla elutasítva");
 await Reject(async()=>await database.CallAsync("api/kezelo/demo-rendelesek/1",HttpMethod.Delete),"Mentett rendelések nem törölhetők");
 await Reject(async()=>await database.CallAsync("api/kezelo/ingatlanok/1",HttpMethod.Delete),"Idegen kulcs védi a csomag ingatlanát");
} finally { if(created!=null) await database.CallAsync("api/kezelo/ruhak/"+created,HttpMethod.Delete); }
using(var connection=new MySqlConnection(connectionString)) {
 await connection.OpenAsync();
 using var demote=new MySqlCommand("UPDATE felhasznalok SET szerep='ugyfel' WHERE id=@id",connection);demote.Parameters.AddWithValue("@id",user!["id"]!.GetValue<int>());await demote.ExecuteNonQueryAsync();
 try { await Reject(async()=>await database.CallAsync("api/kezelo/ruhak"),"Visszavont adminjog következő kérésnél tilt"); }
 finally { demote.CommandText="UPDATE felhasznalok SET szerep='admin' WHERE id=@id";await demote.ExecuteNonQueryAsync(); }
}
await database.CallAsync("api/kijelentkezes",HttpMethod.Post);
await Reject(async()=>await database.CallAsync("api/kezelo/ruhak"),"Kijelentkezés lezárja a munkamenetet");
Console.WriteLine($"MySql.Data: {checks} sikeres integrációs ellenőrzés.");
