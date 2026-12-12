using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
namespace Maison.Admin;

public static class CatalogValidation
{
    private static void Require(bool condition, string message) { if (!condition) throw new InvalidOperationException(message); }
    private static string Text(JsonObject data, string key) => data[key]?.ToString() ?? "";
    private static bool Whole(JsonObject data, string key, long min, long max) => long.TryParse(Text(data, key), out var value) && value >= min && value <= max;
    public static object? SqlValue(JsonNode? value) => value is JsonValue scalar && scalar.TryGetValue<int>(out var number) ? number : value?.ToString();
    public static string[] Validate(string table, JsonObject data)
    {
        Require(new[] { "essential", "signature", "prive" }.Contains(Text(data, "kategoria")), "Válassz érvényes szintet.");
        Require(Text(data, "nev").Trim().Length is >= 2 and <= 150, "A név 2–150 karakter legyen.");
        Require(Whole(data, "ar", 1, 10000000), "Az ár 1–10 000 000 közötti egész szám legyen.");
        Require(Whole(data, "aktiv", 0, 1), "Az állapot 0 vagy 1 legyen.");
        Require(Text(data, "leiras").Length <= 5000, "A leírás legfeljebb 5000 karakter lehet.");
        Require(Text(data,"leiras_en").Length <= 5000,"Az angol leírás legfeljebb 5000 karakter lehet.");
        data["leiras_en"] ??= "";
        var columns = new List<string> { "nev", "kategoria", "ar", "leiras", "leiras_en", "aktiv" };
        if (table == "csomagok")
        {
            Require(Regex.IsMatch(Text(data, "slug"), @"^[a-z0-9][a-z0-9-]{1,79}$"), "A rövid név 2–80 kisbetű, szám vagy kötőjel legyen.");
            Require(data["cimke"] != null && Text(data, "cimke").Length <= 150, "A címke legfeljebb 150 karakter lehet.");
            columns.AddRange(new[] { "slug", "cimke", "ingatlan_id", "auto_id", "ruha_id", "ekszer_id" });
            foreach (var key in new[] { "ingatlan_id", "auto_id", "ruha_id", "ekszer_id" }) Require(Whole(data, key, 1, int.MaxValue), "Válassz négy érvényes összetevőt.");
        }
        else
        {
            Require(ImageDownloader.ValidUrl(Text(data, "kep")), "Teljes HTTP/HTTPS borítóképlink szükséges.");
            var pictures = data["kepek"] as JsonArray ?? throw new InvalidOperationException("A képek listája hiányzik.");
            Require(pictures.Count <= 20 && pictures.All(p => p is JsonValue v && v.TryGetValue<string>(out var url) && ImageDownloader.ValidUrl(url)), "Legfeljebb 20 érvényes képlink adható meg.");
            var urls = new[] { Text(data, "kep") }.Concat(pictures.Select(p => p!.ToString())).Select(url => new Uri(url).AbsoluteUri).Distinct().ToArray();
            Require(urls.Length <= 20, "A borítóképpel együtt legfeljebb 20 kép lehet.");
            data["kep"] = urls[0]; data["kepek_json"] = System.Text.Json.JsonSerializer.Serialize(urls);
            columns.AddRange(new[] { "kep", "kepek_json" });
            if (table == "ingatlanok")
            {
                Require(Text(data, "helyszin").Trim().Length is >= 1 and <= 100 && Whole(data, "ferohely", 1, 30), "Helyszín és 1–30 fős férőhely szükséges.");
                columns.AddRange(new[] { "helyszin", "ferohely" });
                foreach(var key in new[]{"medence","terasz","garazs"}){data[key] ??= 0;Require(Whole(data,key,0,1),"A felszereltség igen/nem érték legyen.");columns.Add(key);}
            }
            if (table is "ruhak" or "ekszerek")
            {
                Require(new[] { "ferfi", "no", "uniszex" }.Contains(Text(data, "nem")), "Válassz férfi, női vagy uniszex kollekciót.");
                columns.Add("nem");
            }
        }
        var allowed = columns.Append("kepek").ToArray();
        Require(data.All(pair => allowed.Contains(pair.Key)), "Ismeretlen szerkesztési mező.");
        return columns.ToArray();
    }
}
