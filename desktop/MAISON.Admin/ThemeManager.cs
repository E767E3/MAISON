using System.IO;
using System.Text.Json;
using System.Windows;
using System.Windows.Media;
namespace Maison.Admin;

// A színkódok a public/atelier.css világos/sötét változóival azonosak.
public static class ThemeManager
{
    public static bool IsDark { get; private set; }
    public static event Action? Changed;
    private static string settingsFile = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "MAISON", "admin-settings.json");
    public static string? LastSaveError { get; private set; }
    public static IReadOnlyDictionary<string, string> Palette(bool dark) => new Dictionary<string, string>
    {
        ["Background"] = dark ? "#101C18" : "#EEE8DD",
        ["Surface"] = dark ? "#182722" : "#F6F0E5",
        ["Surface2"] = dark ? "#22352C" : "#E4DDCE",
        ["Text"] = dark ? "#F0E9DC" : "#253B31",
        ["Muted"] = dark ? "#B4BDB4" : "#62695E",
        ["Accent"] = dark ? "#D3B88B" : "#294D3D",
        ["AccentText"] = dark ? "#DFC99F" : "#79603D",
        // CSS #RRGGBBAA helyett WPF #AARRGGBB.
        ["Line"] = dark ? "#26D6C9AC" : "#26344734",
        ["ButtonText"] = dark ? "#101C18" : "#F6F0E5",
        ["Error"] = dark ? "#FFB5A6" : "#A33D2C",
        ["ErrorLine"] = dark ? "#805E4036" : "#80B65440"
    };
    public static void Initialize(string? file = null)
    {
        if (file != null) settingsFile = file;
        bool dark = false;
        try
        {
            if (File.Exists(settingsFile))
            {
                using var settings = JsonDocument.Parse(File.ReadAllText(settingsFile));
                dark = settings.RootElement.ValueKind == JsonValueKind.Object && settings.RootElement.TryGetProperty("theme", out var theme) && theme.ValueKind == JsonValueKind.String && theme.GetString() == "dark";
            }
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException or JsonException) { }
        Apply(dark, false);
    }
    public static void Apply(bool dark, bool persist = true)
    {
        var app = Application.Current ?? throw new InvalidOperationException("A WPF alkalmazás még nem indult el.");
        app.Dispatcher.VerifyAccess();
        var palette=Palette(dark);
        void SetBrush(object key,string hex)
        {
            var color=(Color)ColorConverter.ConvertFromString(hex);
            // A meglévő szerkesztő és dashboard ugyanazt a brushpéldányt tarthatja.
            if(app.Resources[key] is SolidColorBrush brush && !brush.IsFrozen)brush.Color=color;
            else app.Resources[key]=new SolidColorBrush(color);
        }
        foreach (var (key, hex) in palette)
        {
            app.Resources["Palette" + key + "Color"] = (Color)ColorConverter.ConvertFromString(hex);
            SetBrush(key+"Brush",hex);
        }
        foreach(var (key,role) in new Dictionary<string,string>{{"Gold","AccentText"},{"Ink","Text"},{"Muted","Muted"},{"Line","Line"},{"Forest","Surface"}})SetBrush(key,palette[role]);
        foreach(var (key,role) in new Dictionary<object,string>{{SystemColors.WindowBrushKey,"Surface"},{SystemColors.WindowTextBrushKey,"Text"},{SystemColors.ControlBrushKey,"Surface2"},{SystemColors.ControlTextBrushKey,"Text"},{SystemColors.HighlightBrushKey,"Accent"},{SystemColors.HighlightTextBrushKey,"ButtonText"},{SystemColors.GrayTextBrushKey,"Muted"}})SetBrush(key,palette[role]);
        IsDark = dark;LastSaveError = null;
        if (persist)
        {
            try
            {
                var directory = Path.GetDirectoryName(settingsFile);
                if (!string.IsNullOrEmpty(directory)) Directory.CreateDirectory(directory);
                var temp = settingsFile + ".tmp";
                File.WriteAllText(temp, JsonSerializer.Serialize(new { theme = dark ? "dark" : "light" }));
                File.Move(temp, settingsFile, true);
            }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException) { LastSaveError = "A téma erre a munkamenetre megváltozott, de a beállítás nem menthető."; }
        }
        Changed?.Invoke();
    }
}
