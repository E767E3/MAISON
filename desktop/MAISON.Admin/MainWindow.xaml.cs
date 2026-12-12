using System.ComponentModel;
using System.Globalization;
using System.Net.Http;
using System.Text.Json.Nodes;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Data;
using System.Windows.Input;
using System.Windows.Threading;
namespace Maison.Admin;

public partial class MainWindow : Window
{
    private DatabaseClient? api;
    private string table = "dashboard";
    private int? selectedId;
    private bool busy, buildingForm, dirty, restoringSelection, closing;
    private CancellationTokenSource? operation;
    private ICollectionView? view;
    private List<CatalogRecord> records = new();
    private List<string> gallery = new();
    private readonly Dictionary<string, FrameworkElement> fields = new();
    private readonly Dictionary<string, JsonArray> assets = new();
    private readonly Dictionary<string, (JsonArray Rows, DateTimeOffset Fetched)> catalogCache = new();
    private readonly DispatcherTimer previewDelay = new() { Interval = TimeSpan.FromMilliseconds(450) };
    private static readonly string[] AssetTables = { "ingatlanok", "autok", "ruhak", "ekszerek" };
    private static readonly Dictionary<string, string> Titles = new() {
        ["dashboard"] = "Áttekintés", ["admin-naplo"] = "Műveleti napló", ["ingatlanok"] = "Apartmanok", ["autok"] = "Autók", ["ruhak"] = "Ruhatár",
        ["ekszerek"] = "Ékszerek", ["csomagok"] = "Élménycsomagok",
        ["erdeklodesek"] = "Érdeklődések", ["demo-rendelesek"] = "Demó rendelések", ["kapcsolat-uzenetek"] = "Kapcsolat · üzenetek"
    };
    private bool ReadOnly => table is "dashboard" or "admin-naplo" or "erdeklodesek" or "demo-rendelesek" or "kapcsolat-uzenetek";
    public MainWindow()
    {
        InitializeComponent();
        ThemeManager.Changed += UpdateThemeButton;
        Closed += (_, _) => ThemeManager.Changed -= UpdateThemeButton;
        UpdateThemeButton();
        DatabaseConfig.Text = System.IO.Path.Combine(AppContext.BaseDirectory, "db.env");
        previewDelay.Tick += (_, _) => { previewDelay.Stop(); UpdateGalleryFromFields(); };
    }
    private void SetBusy(bool value, bool cancellable = false)
    {
        busy = value;
        LoginButton.IsEnabled = LogoutButton.IsEnabled = RefreshButton.IsEnabled = !value;
        NewButton.IsEnabled = SaveButton.IsEnabled = !value && !ReadOnly;
        DeleteButton.IsEnabled = !value && selectedId != null && !ReadOnly;
        Editor.IsEnabled = Sidebar.IsEnabled = Records.IsEnabled = !value;
        BusyIndicator.Visibility = value ? Visibility.Visible : Visibility.Collapsed;
        CancelButton.Visibility = value && cancellable ? Visibility.Visible : Visibility.Collapsed;
    }
    private async Task Run(Func<CancellationToken, Task> action, bool cancellable = false)
    {
        if (busy) return;
        operation?.Dispose(); operation = new CancellationTokenSource();
        SetBusy(true, cancellable); Status.Text = "Betöltés…";
        try { await action(operation.Token); }
        catch (OperationCanceledException) { if (!closing) Status.Text = "A betöltés megszakadt. Újra próbálhatod."; }
        catch (Exception ex) { if (!closing) Status.Text = ex.Message; }
        finally { if (!closing) SetBusy(false); }
    }
    private async void Login_Click(object sender, RoutedEventArgs e) => await Run(async token =>
    {
        if (string.IsNullOrWhiteSpace(Email.Text) || Password.Password.Length == 0)
            throw new InvalidOperationException("Add meg az e-mail-címedet és a jelszavadat.");
        api?.Dispose(); api = new DatabaseClient(DatabaseSettings.Load(DatabaseConfig.Text.Trim()));
        var password = Password.Password; Password.Clear();
        var user = await api.CallAsync("api/bejelentkezes", HttpMethod.Post, new JsonObject { ["email"] = Email.Text.Trim(), ["jelszo"] = password }, token);
        if (user?["szerep"]?.ToString() != "admin")
        {
            try { await api.CallAsync("api/kijelentkezes", HttpMethod.Post, token: token); }
            finally { api.Dispose(); api = null; }
            throw new InvalidOperationException("Ez a fiók nem admin. A szerveren: npm run admin -- email@pelda.hu");
        }
        UserName.Text = user["nev"]?.ToString() ?? "Adminisztrátor";
        UserInitials.Text = string.Concat(UserName.Text.Split(' ', StringSplitOptions.RemoveEmptyEntries).Take(2).Select(part => part[0])).ToUpperInvariant();
        catalogCache.Clear(); assets.Clear(); table = "dashboard";
        LoginPanel.Visibility = Visibility.Collapsed; Workspace.Visibility = Visibility.Visible;
        await Reload(token);
    });
    private void Password_KeyDown(object sender, KeyEventArgs e) { if (e.Key == Key.Enter && !busy) Login_Click(sender, e); }
    private async Task<JsonArray> FetchTable(string name, bool force, CancellationToken token)
    {
        var age = TimeSpan.FromSeconds(name is "erdeklodesek" or "demo-rendelesek" or "kapcsolat-uzenetek" ? 20 : 60);
        if (!force && catalogCache.TryGetValue(name, out var cached) && DateTimeOffset.UtcNow - cached.Fetched < age) return cached.Rows;
        var data = (JsonArray)(await api!.CallAsync("api/kezelo/" + name, token: token) ?? new JsonArray());
        catalogCache[name] = (data, DateTimeOffset.UtcNow);
        return data;
    }
    private async Task Reload(CancellationToken token, bool force = false, int? preferId = null)
    {
        var currentTable = table;
        CollectionArea.Visibility = currentTable == "dashboard" ? Visibility.Collapsed : Visibility.Visible;
        DashboardArea.Visibility = currentTable == "dashboard" ? Visibility.Visible : Visibility.Collapsed;
        if (currentTable == "dashboard") {
            var summary = await api!.CallAsync("api/studio/dashboard", token: token);
            BuildStudioDashboard(summary); CategoryTitle.Text="Áttekintés"; RecordCount.Text="A helyi demórendszer aktuális állapota"; NewButton.Visibility=Visibility.Collapsed;
            foreach(var button in Sidebar.Children.OfType<Button>()) button.Style=(Style)FindResource((string)button.Tag==table?"SidebarActive":"SidebarButton");
            Status.Text="Áttekintés frissítve."; return;
        }
        var rows = await FetchTable(currentTable, force, token);
        if (currentTable == "csomagok")
        {
            // A négy összetevőlista párhuzamosan érkezik; a friss gyorsítótárat újra használjuk.
            var groups = await Task.WhenAll(AssetTables.Select(name => FetchTable(name, force, token)));
            for (int i = 0; i < AssetTables.Length; i++) assets[AssetTables[i]] = groups[i];
        }
        token.ThrowIfCancellationRequested();
        records = rows.Where(row => row != null).Select(row => new CatalogRecord(row!)).ToList();
        view = CollectionViewSource.GetDefaultView(records);
        view.Filter = MatchesFilter;
        restoringSelection = true; Records.ItemsSource = view; restoringSelection = false;
        CategoryTitle.Text = Titles[currentTable];
        TierFilter.IsEnabled = !ReadOnly;
        NewButton.Visibility = EditActions.Visibility = ReadOnly ? Visibility.Collapsed : Visibility.Visible;
        foreach (var button in Sidebar.Children.OfType<Button>()) button.Style = (Style)FindResource((string)button.Tag == table ? "SidebarActive" : "SidebarButton");
        UpdateCount();
        var selected = records.FirstOrDefault(row => row.Id == preferId) ?? view.Cast<CatalogRecord>().FirstOrDefault();
        restoringSelection = true; Records.SelectedItem = selected; restoringSelection = false;
        BuildForm(selected?.Data);
        var fetched = catalogCache[currentTable].Fetched.ToLocalTime();
        CacheInfo.Text = "Adatok: " + fetched.ToString("HH:mm:ss") + "  ·  képek: memória-gyorsítótár";
        Status.Text = $"{records.Count} rekord betöltve. Válassz tételt a szerkesztéshez.";
    }
    private bool MatchesFilter(object item)
    {
        if (item is not CatalogRecord record) return false;
        var tier = (TierFilter?.SelectedItem as ComboBoxItem)?.Tag?.ToString() ?? "all";
        if (!ReadOnly && tier != "all" && tier != record.Category) return false;
        var term = SearchBox?.Text.Trim() ?? "";
        return term.Length == 0 || CultureInfo.GetCultureInfo("hu-HU").CompareInfo.IndexOf(record.SearchText, term, CompareOptions.IgnoreCase | CompareOptions.IgnoreNonSpace) >= 0;
    }
    private void Filter_Changed(object sender, RoutedEventArgs e) { view?.Refresh(); if (RecordCount != null && view != null) UpdateCount(); }
    private void UpdateCount()
    {
        var count = view?.Cast<CatalogRecord>().Count() ?? 0;
        RecordCount.Text = $"{count} találat / {records.Count} rekord" + (ReadOnly ? "  ·  mentett kérések" : $"  ·  {records.Count(record => record.Active)} aktív");
        EmptyList.Visibility = count == 0 ? Visibility.Visible : Visibility.Collapsed;
    }
    private bool ConfirmDiscard() => !dirty || MessageBox.Show("A módosítások még nincsenek elmentve. Elveted őket?", "MAISON · Nem mentett változtatások", MessageBoxButton.YesNo, MessageBoxImage.Question) == MessageBoxResult.Yes;
    private async void Category_Click(object sender, RoutedEventArgs e)
    {
        if (busy || !ConfirmDiscard()) return;
        table = (string)((Button)sender).Tag;
        dirty = false; SearchBox.Clear(); TierFilter.SelectedIndex = 0;
        await Run(token => Reload(token), true);
    }
    private async void Refresh_Click(object sender, RoutedEventArgs e)
    {
        if (!ConfirmDiscard()) return;
        var id = selectedId; dirty = false; ImageCache.Clear(); PreviewImage.Url = "";
        await Run(token => Reload(token, true, id), true);
    }
    private void MarkDirty()
    {
        if (buildingForm || ReadOnly) return;
        dirty = true; EditorMode.Text = "NEM MENTETT VÁLTOZTATÁSOK";
    }
    private void SchedulePreview() { if (buildingForm) return; previewDelay.Stop(); previewDelay.Start(); }
    private void AddText(string key, string label, string value = "", bool multiline = false)
    {
        Editor.Children.Add(new TextBlock { Text = label, Style = (Style)FindResource("FieldLabel") });
        var box = new TextBox { Text = value, AcceptsReturn = multiline, TextWrapping = multiline ? TextWrapping.Wrap : TextWrapping.NoWrap, MinHeight = multiline ? 90 : 0, Height = multiline ? 110 : double.NaN, VerticalScrollBarVisibility = multiline ? ScrollBarVisibility.Auto : ScrollBarVisibility.Hidden };
        fields[key] = box; Editor.Children.Add(box);
        box.TextChanged += (_, _) => { MarkDirty(); if (key is "kep" or "kepek") SchedulePreview(); };
    }
    private void AddChoice(string key, string label, IEnumerable<KeyValuePair<string, string>> options, string value)
    {
        Editor.Children.Add(new TextBlock { Text = label, Style = (Style)FindResource("FieldLabel") });
        var box = new ComboBox { DisplayMemberPath = "Value", SelectedValuePath = "Key", ItemsSource = options.ToList(), SelectedValue = value };
        if (box.SelectedIndex < 0) box.SelectedIndex = 0;
        fields[key] = box; Editor.Children.Add(box);
        box.SelectionChanged += (_, _) => { MarkDirty(); if (key.EndsWith("_id")) SchedulePreview(); };
    }
    private void BuildForm(JsonNode? row)
    {
        previewDelay.Stop(); buildingForm = true;
        try
        {
            fields.Clear(); Editor.Children.Clear(); selectedId = row?["id"]?.GetValue<int>();
            EditorMode.Text = ReadOnly ? "MENTETT KÉRÉS" : selectedId == null ? "ÚJ KOLLEKCIÓELEM" : "SZERKESZTÉS · #" + selectedId;
            EditorTitle.Text = row?["nev"]?.ToString() ?? (ReadOnly ? "Részletek" : "Új tétel");
            DeleteButton.IsEnabled = !busy && selectedId != null && !ReadOnly;
            GalleryPanel.Visibility = ReadOnly ? Visibility.Collapsed : Visibility.Visible;
            EditorScroll.ScrollToTop();
            if (ReadOnly) { BuildRequest(row); SetGallery(new()); return; }
            string Get(string key, string fallback = "") => row?[key]?.ToString() ?? fallback;
            AddText("nev", "MEGNEVEZÉS", Get("nev"));
            AddChoice("kategoria", "KOLLEKCIÓ SZINTJE", new Dictionary<string, string> { ["essential"] = "Essential", ["signature"] = "Signature", ["prive"] = "Privé" }, Get("kategoria", "essential"));
            AddText("ar", "NAPI BÉRLETI DÍJ · FT", Get("ar", "10000"));
            AddChoice("aktiv", "MEGJELENÉS AZ OLDALON", new Dictionary<string, string> { ["1"] = "Aktív · megjelenik", ["0"] = "Inaktív · rejtett" }, Get("aktiv", "1"));
            if (table == "csomagok")
            {
                AddText("slug", "RÖVID NÉV · KISBETŰ, SZÁM, KÖTŐJEL", Get("slug"));
                AddText("cimke", "CÍMKE", Get("cimke"));
                foreach (var (assetTable, key, label) in new[] { ("ingatlanok", "ingatlan_id", "APARTMAN"), ("autok", "auto_id", "AUTÓ"), ("ruhak", "ruha_id", "RUHATÁR"), ("ekszerek", "ekszer_id", "ÉKSZER") })
                    AddChoice(key, label, assets[assetTable].Select(a => new KeyValuePair<string, string>(a!["id"]!.ToString(), $"#{a["id"]} · {a["nev"]}" + (a["aktiv"]?.ToString() == "0" ? " · inaktív" : ""))), Get(key));
            }
            else
            {
                if (table == "ingatlanok") { AddText("helyszin", "HELYSZÍN", Get("helyszin")); AddText("ferohely", "FÉRŐHELY · 1–30 FŐ", Get("ferohely", "2"));
                  foreach(var pair in new Dictionary<string,string>{{"medence","MEDENCE"},{"terasz","TERASZ"},{"garazs","GARÁZS"}})AddChoice(pair.Key,pair.Value,new Dictionary<string,string>{{"0","Nem"},{"1","Igen"}},Get(pair.Key,"0")); }
                if (table is "ruhak" or "ekszerek") AddChoice("nem", "KOLLEKCIÓ", new Dictionary<string, string> { ["ferfi"] = "Férfi", ["no"] = "Női", ["uniszex"] = "Uniszex" }, Get("nem", "uniszex"));
                AddText("kep", "BORÍTÓKÉP · TELJES HTTP/HTTPS LINK", Get("kep"));
                AddText("kepek", "GALÉRIA · SORONKÉNT EGY KÉPLINK, MAX. 20", string.Join(Environment.NewLine, GalleryLinks.FromRow(row)), true);
                var imageNote=new TextBlock { Text = "Az előnézet gépelés után frissül. A képek internetes linkekről töltődnek.", FontSize = 10, Margin = new Thickness(0, -6, 0, 17) };imageNote.SetResourceReference(TextBlock.ForegroundProperty,"MutedBrush");Editor.Children.Add(imageNote);
            }
            AddText("leiras", "MAGYAR LEÍRÁS", Get("leiras"), true);
            AddText("leiras_en", "ANGOL LEÍRÁS · OPCIONÁLIS", Get("leiras_en"), true);
            UpdateGalleryFromFields();
        }
        finally { buildingForm = false; dirty = false; }
    }
    private void AddDetail(string label, string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return;
        Editor.Children.Add(new TextBlock { Text = label, Style = (Style)FindResource("FieldLabel"), Margin = new Thickness(0, 0, 0, 6) });
        Editor.Children.Add(new TextBox { Text = value, IsReadOnly = true, TextWrapping = TextWrapping.Wrap, AcceptsReturn = true, Background = System.Windows.Media.Brushes.Transparent, BorderThickness = new Thickness(0), Padding = new Thickness(0), Margin = new Thickness(0, 0, 0, 22) });
    }
    private static JsonNode? ParseJson(JsonNode? value)
    {
        if (value is not JsonValue) return value;
        try { return JsonNode.Parse(value.ToString()); } catch { return null; }
    }
    private void BuildRequest(JsonNode? row)
    {
        if (table == "admin-naplo" && row != null) { foreach(var pair in new[] { ("admin_email","ADMINISZTRÁTOR"),("muvelet","MŰVELET"),("tabla","TERÜLET"),("rekord_azonosito","REKORDAZONOSÍTÓ"),("reszletek","RÉSZLETEK"),("letrehozva","IDŐPONT") }) AddDetail(pair.Item2,row[pair.Item1]?.ToString()); return; }
        if (row == null) { AddDetail("RÉSZLETEK", "Válassz egy mentett kérést a listából."); return; }
        AddDetail("TÍPUS", table == "kapcsolat-uzenetek" ? "Kapcsolatfelvételi üzenet" : table == "demo-rendelesek" ? "Demó rendelés · nem fizetés és nem foglalás" : "Érdeklődés · nem végleges foglalás");
        foreach (var (key, label) in new[] { ("nev", "KAPCSOLATTARTÓ"), ("email", "E-MAIL-CÍM"), ("letrehozva", "LÉTREHOZVA"), ("allapot", "ÁLLAPOT"), ("targy", "TÁRGY"), ("erkezes", "ÉRKEZÉS"), ("ejszakak", "ÉJSZAKÁK"), ("osszeg", "ÖSSZEG · FT"), ("uzenet", "ÜZENET") }) AddDetail(label, key=="allapot" ? CatalogRecord.FriendlyState(row[key]?.ToString() ?? "") : row[key]?.ToString());
        if (table == "kapcsolat-uzenetek")
        {
            AddDetail("KORÁBBI VÁLASZ", row["valasz"]?.ToString());
            AddDetail("VÁLASZ DÁTUMA", row["valasz_datum"]?.ToString());
            var answer = new TextBox { Text = row["valasz"]?.ToString() ?? "", AcceptsReturn = true, TextWrapping = TextWrapping.Wrap, MinHeight = 120, MaxLength = 4000, Margin = new Thickness(0,0,0,12) };
            var send = new Button { Content = "Válasz mentése a felhasználó fiókjába", MinHeight = 42, Margin = new Thickness(0,0,0,25) };
            var messageId = row["id"]!.ToString();
            send.Click += async (_, _) => await Run(async token => {
                await api!.CallAsync("api/kezelo/kapcsolat-uzenetek/" + messageId, HttpMethod.Put, new JsonObject { ["valasz"] = answer.Text }, token);
                await Reload(token, true, int.Parse(messageId));
                Status.Text = "Válasz mentve. A belépve küldött üzenet válasza a felhasználó fiókjában látható; e-mailt nem küldtünk.";
            });
            Editor.Children.Add(answer); Editor.Children.Add(send);
        }
        if (table == "demo-rendelesek" && row["allapot"]?.ToString() != "lemondva")
        {
            var state = new ComboBox { MinHeight = 38, Margin = new Thickness(0,0,0,12) };
            foreach (var pair in new[] { ("egyeztetes", "Egyeztetés alatt"), ("jovahagyva", "Jóváhagyva"), ("lemondva", "Lemondva · időpont felszabadítása") })
                if (row["allapot"]?.ToString() != "jovahagyva" || pair.Item1 == "lemondva") state.Items.Add(new ComboBoxItem { Tag = pair.Item1, Content = pair.Item2 });
            state.SelectedIndex = 0;
            var save = new Button { Content = "Rendelési állapot mentése", MinHeight = 42, Margin = new Thickness(0,0,0,25) };
            var orderId = row["id"]!.ToString();
            save.Click += async (_, _) => {
                if (MessageBox.Show(this, "Mented a rendelés új állapotát? Lemondáskor az időszak felszabadul.", "Rendelés állapota", MessageBoxButton.YesNo) != MessageBoxResult.Yes) return;
                await Run(async token => {
                    await api!.CallAsync("api/kezelo/demo-rendelesek/" + orderId, HttpMethod.Put, new JsonObject { ["allapot"] = ((ComboBoxItem)state.SelectedItem).Tag.ToString() }, token);
                    await Reload(token, true, int.Parse(orderId));
                });
            };
            Editor.Children.Add(state); Editor.Children.Add(save);
        }
        var options = ParseJson(row["opciok_json"]);
        if (options != null) AddOptions(options);
        if (ParseJson(row["tetelek_json"]) is JsonArray items)
            foreach (var item in items)
            {
                if (item is not JsonObject) { AddDetail("ÖSSZETEVŐ", item?.ToString()); continue; }
                AddDetail("CSOMAG", item["nev"]?.ToString());
                AddDetail("IDŐPONT", $"{item["erkezes"]} – {item["tavozas"]} · {item["ejszakak"]} éj");
                if (item["tetelek"] is JsonArray parts) AddDetail("ÖSSZETEVŐK", string.Join(" · ", parts.Select(part => part?.ToString())));
                if (item["opciok"] is JsonNode opt) AddOptions(opt);
            }
    }
    private void AddOptions(JsonNode options)
    {
        if (options is not JsonObject) return;
        AddDetail("VENDÉGEK", options["vendegszam"] + " fő");
        if (options["vendeg_ruhazat"] is JsonArray wardrobe)
            for (var i = 0; i < wardrobe.Count; i++) AddDetail($"{i + 1}. VENDÉG RUHÁZATA", $"{wardrobe[i]?["ruha_nev"]} · {wardrobe[i]?["meret"]} · {wardrobe[i]?["ekszer_nev"]}");
        var travel = options["utazas"]?.ToString() ?? "nincs";
        AddDetail("ÉRKEZÉS MÓDJA", new Dictionary<string, string> { ["nincs"] = "Önálló érkezés", ["transzfer"] = "Reptéri transzfer", ["repteri_auto"] = "Bérelt autó a repülőtéren" }.GetValueOrDefault(travel, travel));
        AddDetail("JÁRAT / ÉRKEZÉSI IDŐ", options["jarat"]?.ToString());
        AddDetail("TÁVOZÁS", options["tavozas"]?.ToString());
        if (options["vendegek"] is JsonArray guests) AddDetail("OPCIONÁLIS VENDÉGADATOK", string.Join(Environment.NewLine, guests.Select((g, i) => $"{i + 1}. vendég: " + new Dictionary<string, string> { ["no"] = "Nő", ["ferfi"] = "Férfi", ["egyeb"] = "Egyéb", ["nem_adom_meg"] = "Nincs megadva" }.GetValueOrDefault(g?.ToString() ?? "", "Nincs megadva"))));
    }
    private void UpdateGalleryFromFields()
    {
        if (ReadOnly) return;
        var urls = new List<string>();
        if (table == "csomagok")
        {
            foreach (var (assetTable, field) in new[] { ("ingatlanok", "ingatlan_id"), ("autok", "auto_id"), ("ruhak", "ruha_id"), ("ekszerek", "ekszer_id") })
                if (fields.GetValueOrDefault(field) is ComboBox choice && assets.TryGetValue(assetTable, out var group))
                    urls.AddRange(GalleryLinks.FromRow(group.FirstOrDefault(row => row?["id"]?.ToString() == choice.SelectedValue?.ToString())));
        }
        else
        {
            if (fields.GetValueOrDefault("kep") is TextBox cover) urls.Add(cover.Text.Trim());
            if (fields.GetValueOrDefault("kepek") is TextBox extras) urls.AddRange(extras.Text.Split(new[] { '\r', '\n' }, StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries));
        }
        SetGallery(urls.Where(ImageDownloader.ValidUrl).Distinct().Take(table == "csomagok" ? 80 : 20).ToList());
    }
    private void SetGallery(List<string> urls)
    {
        var old = GalleryThumbs.SelectedItem as string;
        gallery = urls; GalleryThumbs.ItemsSource = gallery;
        GalleryThumbs.SelectedIndex = old != null && gallery.Contains(old) ? gallery.IndexOf(old) : gallery.Count > 0 ? 0 : -1;
        ShowImage();
    }
    private void ShowImage()
    {
        int index = GalleryThumbs.SelectedIndex;
        if (index >= 0 && index < gallery.Count) GalleryThumbs.ScrollIntoView(gallery[index]);
        PreviewImage.Url = index >= 0 && index < gallery.Count ? gallery[index] : "";
        GalleryCaption.Text = gallery.Count == 0 ? "Még nincs megadott kép" : $"{index + 1} / {gallery.Count} kép" + (table == "csomagok" ? " · a csomag összetevői" : index == 0 ? " · borítókép" : " · galéria");
        OpenGalleryButton.IsEnabled = gallery.Count > 0;
        PrevImageButton.IsEnabled = NextImageButton.IsEnabled = gallery.Count > 1;
    }
    private void GalleryThumbs_SelectionChanged(object sender, SelectionChangedEventArgs e) => ShowImage();
    private void PreviousImage_Click(object sender, RoutedEventArgs e) { if (gallery.Count > 0) GalleryThumbs.SelectedIndex = (GalleryThumbs.SelectedIndex - 1 + gallery.Count) % gallery.Count; }
    private void NextImage_Click(object sender, RoutedEventArgs e) { if (gallery.Count > 0) GalleryThumbs.SelectedIndex = (GalleryThumbs.SelectedIndex + 1) % gallery.Count; }
    private void OpenGallery_Click(object sender, RoutedEventArgs e) { if (gallery.Count > 0) new ImageViewerWindow(gallery, GalleryThumbs.SelectedIndex, EditorTitle.Text) { Owner = this }.ShowDialog(); }
    private void Records_SelectionChanged(object sender, SelectionChangedEventArgs e)
    {
        if (restoringSelection || busy) return;
        if (!ConfirmDiscard())
        {
            restoringSelection = true; Records.SelectedItem = records.FirstOrDefault(record => record.Id == selectedId); restoringSelection = false; return;
        }
        BuildForm((Records.SelectedItem as CatalogRecord)?.Data);
    }
    private void New_Click(object sender, RoutedEventArgs e)
    {
        if (busy || ReadOnly || !ConfirmDiscard()) return;
        restoringSelection = true; Records.UnselectAll(); restoringSelection = false;
        BuildForm(null); Status.Text = "Új tétel. Add meg a részleteket, majd mentsd el.";
    }
    private JsonObject ReadForm()
    {
        var result = new JsonObject();
        foreach (var (key, control) in fields)
        {
            var value = control is TextBox text ? text.Text.Trim() : ((ComboBox)control).SelectedValue?.ToString() ?? "";
            if (key == "kepek")
            {
                var array = new JsonArray();
                foreach (var url in value.Split(new[] { '\r', '\n' }, StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries).Distinct()) array.Add(url);
                result[key] = array;
            }
            else if (key is "ar" or "ferohely" or "aktiv" or "medence" or "terasz" or "garazs" || key.EndsWith("_id"))
            {
                if (!int.TryParse(value, out var number)) throw new InvalidOperationException($"A(z) {key} mező egész szám legyen.");
                result[key] = number;
            }
            else result[key] = value;
        }
        return result;
    }
    private async void Save_Click(object sender, RoutedEventArgs e) => await Run(async token =>
    {
        var result = await api!.CallAsync("api/kezelo/" + table + (selectedId == null ? "" : "/" + selectedId), selectedId == null ? HttpMethod.Post : HttpMethod.Put, ReadForm(), token);
        var id = result?["id"]?.GetValue<int>() ?? selectedId;
        dirty = false; catalogCache.Clear(); assets.Clear();
        await Reload(token, true, id); Status.Text = "Sikeres mentés. A változtatások az adatbázisba kerültek.";
    });
    private async void Delete_Click(object sender, RoutedEventArgs e)
    {
        if (busy || selectedId == null || MessageBox.Show("Biztosan törlöd ezt a tételt? Ha más rekord használja, válaszd inkább az inaktív állapotot.", "MAISON · Törlés", MessageBoxButton.YesNo, MessageBoxImage.Question) != MessageBoxResult.Yes) return;
        await Run(async token => { await api!.CallAsync($"api/kezelo/{table}/{selectedId}", HttpMethod.Delete, token: token); dirty = false; catalogCache.Clear(); assets.Clear(); await Reload(token, true); Status.Text = "A tételt töröltük."; });
    }
    private async void Logout_Click(object sender, RoutedEventArgs e)
    {
        if (!ConfirmDiscard()) return;
        await Run(async token =>
        {
            try { if (api != null) await api.CallAsync("api/kijelentkezes", HttpMethod.Post, token: token); }
            finally
            {
                api?.Dispose(); api = null; dirty = false; previewDelay.Stop(); catalogCache.Clear(); assets.Clear(); ImageCache.Clear();
                Records.ItemsSource = null; fields.Clear(); Editor.Children.Clear(); SetGallery(new());
                Password.Clear(); Workspace.Visibility = Visibility.Collapsed; LoginPanel.Visibility = Visibility.Visible;
                CacheInfo.Text = ""; Status.Text = "Kijelentkeztél. A helyi gyorsítótárat kiürítettük.";
            }
        });
    }
    private void Cancel_Click(object sender, RoutedEventArgs e) => operation?.Cancel();
    private async void Window_Closing(object? sender, CancelEventArgs e)
    {
        if (closing) return;
        if (!ConfirmDiscard()) { e.Cancel = true; return; }
        closing = true; previewDelay.Stop(); operation?.Cancel();
        if (api == null) return;
        e.Cancel = true; IsEnabled = false;
        var client = api; api = null;
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(2));
        try { await client.CallAsync("api/kijelentkezes", HttpMethod.Post, token: timeout.Token); } catch { }
        client.Dispose(); Close();
    }
}
