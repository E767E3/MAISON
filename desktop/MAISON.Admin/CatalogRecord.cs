using System.Globalization;
using System.Text.Json.Nodes;
namespace Maison.Admin;

public sealed class CatalogRecord
{
    public JsonNode Data { get; }
    public int Id => Data["id"]!.GetValue<int>();
    public string Name => Data["nev"]?.ToString() ?? Data["muvelet"]?.ToString() ?? "MAISON-élmény";
    public string Category => Data["kategoria"]?.ToString() ?? "";
    public string Subtitle => Data["admin_email"]?.ToString() ?? Data["helyszin"]?.ToString() ?? Data["email"]?.ToString() ?? Data["ingatlan_nev"]?.ToString() ?? "MAISON KOLLEKCIÓ · #" + Id;
    public string TierLabel => Data["tabla"] != null ? "ADMINMŰVELET" : new Dictionary<string, string> { ["essential"] = "ESSENTIAL", ["signature"] = "SIGNATURE", ["prive"] = "PRIVÉ" }.GetValueOrDefault(Category, "MENTETT KÉRÉS");
    public bool Active => Data["aktiv"]?.ToString() != "0";
    public static string FriendlyState(string state) => state switch { "beerkezett" => "Beérkezett", "egyeztetes" => "Egyeztetés alatt", "jovahagyva" => "Jóváhagyva", "lemondva" => "Lemondva", "uj" => "Új", "feldolgozas" => "Feldolgozás alatt", "lezart" => "Lezárt", _ => state };
    public string StateLabel => Data["aktiv"] != null ? Active ? "● Aktív" : "○ Inaktív" : FriendlyState(Data["allapot"]?.ToString() ?? "Demó");
    public string PriceLabel => decimal.TryParse((Data["ar"] ?? Data["osszeg"])?.ToString(), out var price) ? price.ToString("N0", CultureInfo.GetCultureInfo("hu-HU")) + " Ft" : "";
    public string ImageUrl => GalleryLinks.FromRow(Data).FirstOrDefault() ?? "";
    public string SearchText => $"{Id} {Name} {Subtitle} {Category} {Data["allapot"]} {Data["targy"]} {Data["uzenet"]} {Data["tabla"]} {Data["rekord_azonosito"]} {Data["reszletek"]}";
    public CatalogRecord(JsonNode data) => Data = data;
}
public static class GalleryLinks
{
    public static List<string> FromRow(JsonNode? row)
    {
        var values = new List<string>();
        if (row?["kep"]?.ToString() is string cover) values.Add(cover);
        JsonNode? pictures = row?["kepek"];
        if (pictures == null && row?["kepek_json"] is JsonNode legacy)
        {
            try { pictures = legacy is JsonArray ? legacy : JsonNode.Parse(legacy.ToString()); } catch { }
        }
        if (pictures is JsonArray array) values.AddRange(array.Select(item => item?.ToString() ?? ""));
        return values.Where(ImageDownloader.ValidUrl).Distinct().Take(20).ToList();
    }
}
