using Maison.Admin;
using System.Net;
using System.Text.Json.Nodes;

int checks = 0;
void Check(bool condition, string label) { if (!condition) throw new Exception(label); Console.WriteLine($"OK {++checks}: {label}"); }
async Task Reject(Func<Task> action, string label)
{
    try { await action(); } catch { Check(true, label); return; }
    throw new Exception("Nem lett elutasítva: " + label);
}
var now = DateTimeOffset.UtcNow;
var cache = new MemoryLru<string>(2, 10, TimeSpan.FromSeconds(5), () => now);
cache.Put("a", "A", 3); cache.Put("b", "B", 3);
Check(cache.TryGet("a", out var a) && a == "A", "Visszatérő képhez gyorsítótár-találat");
cache.Put("c", "C", 3);
Check(!cache.TryGet("b", out _) && cache.TryGet("a", out _), "A legrégebben használt bejegyzés ürül");
cache.Put("large", "L", 11); Check(!cache.TryGet("large", out _), "Memóriakeretnél nagyobb kép nem marad a cache-ben");
now += TimeSpan.FromSeconds(6); Check(!cache.TryGet("a", out _), "Lejárt gyorsítótár új letöltést kér");
cache.Put("x", "X", 7); cache.Put("y", "Y", 7); Check(!cache.TryGet("x", out _) && cache.TryGet("y", out _), "A bájtkeret a darabszámkorláttól függetlenül érvényesül");
cache.Clear(); Check(!cache.TryGet("y", out _), "Kijelentkezés / frissítés kiüríti a gyorsítótárat");
foreach (var url in new[] {"file:///C:/test.png", "data:image/png;base64,abc", "https://user:pass@example.com/a.png", "nem-link"})
    Check(!ImageDownloader.ValidUrl(url), "Nem engedélyezett képlink elutasítva: " + url.Split(':')[0]);
var row = JsonNode.Parse("""{"id":1,"nev":"Porsche","kategoria":"prive","ar":149000,"kep":"https://example.com/cover.jpg","kepek":["https://example.com/cover.jpg","https://example.com/side.jpg","file:///test"]}""")!;
Check(GalleryLinks.FromRow(row).Count == 2, "Borító és extra képek ismétlés nélkül, érvényes URL-ekkel");
var record = new CatalogRecord(row);
Check(record.ImageUrl.EndsWith("cover.jpg") && record.TierLabel == "PRIVÉ" && record.PriceLabel.Contains("149"), "A listakártya helyes képet, szintet és árat kap");
var legacy = JsonNode.Parse("""{"kep":"https://example.com/a.jpg","kepek_json":"[\"https://example.com/b.jpg\"]"}""")!;
Check(GalleryLinks.FromRow(legacy).Count == 2, "Régi kepek_json formátum is megjeleníthető");
using (var downloader = new ImageDownloader(new FakeHandler((_,_) => Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK) { Content = Image(new byte[]{1,2,3}) }))))
{
    Check((await downloader.DownloadAsync("https://example.com/a.jpg", default)).Length == 3, "Kép letölthető külön HTTP klienssel");
    await Reject(() => downloader.DownloadAsync("file:///test", default), "Helyi fájl nem nyitható képlinkként");
    using var canceled = new CancellationTokenSource(); canceled.Cancel();
    await Reject(() => downloader.DownloadAsync("https://example.com/a.jpg", canceled.Token), "Megszakított nézet nem vár tovább a hálózatra");
    Check((await downloader.DownloadAsync("https://example.com/a.jpg", default)).Length == 3, "Megszakítás után is használható a letöltő");
}
using (var downloader = new ImageDownloader(new FakeHandler((_,_) => Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK) { Content = Image(new byte[ImageDownloader.MaximumBytes+1]) }))))
    await Reject(() => downloader.DownloadAsync("https://example.com/large.jpg", default), "12 MB-nál nagyobb HTTP tartalom elutasítva");
using (var downloader = new ImageDownloader(new FakeHandler((_,_) => Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK) { Content = new StringContent("<html>Not an image</html>") }))))
    await Reject(() => downloader.DownloadAsync("https://example.com/not-image", default), "HTML oldal nem kezelhető képként");
int active=0, maximum=0;
using (var downloader = new ImageDownloader(new FakeHandler(async (_, token) => {
    var count=Interlocked.Increment(ref active);
    int old; do {old=Volatile.Read(ref maximum);} while(count>old && Interlocked.CompareExchange(ref maximum,count,old)!=old);
    await Task.Delay(30, token); Interlocked.Decrement(ref active);
    return new HttpResponseMessage(HttpStatusCode.OK) {Content=Image(new byte[]{1})};
})))
{
    await Task.WhenAll(Enumerable.Range(0,12).Select(i=>downloader.DownloadAsync($"https://example.com/{i}.jpg",default)));
    Check(maximum == 4, "Legfeljebb négy párhuzamos képletöltés terheli a hálózatot");
}
Console.WriteLine($"MAISON Studio: {checks} sikeres ellenőrzés.");
static HttpContent Image(byte[] data)
{
    var content = new ByteArrayContent(data); content.Headers.ContentType = new("image/jpeg"); return content;
}
sealed class FakeHandler(Func<HttpRequestMessage,CancellationToken,Task<HttpResponseMessage>> send) : HttpMessageHandler
{
    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken token) => send(request, token);
}
