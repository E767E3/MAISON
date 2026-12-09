using System.IO;
using System.Collections.Concurrent;
using System.Windows.Media.Imaging;
namespace Maison.Admin;

public static class ImageCache
{
    // Külön méretű bélyegkép / előnézet / nagyítás, legfeljebb 64 MB dekódolt kép.
    private static readonly MemoryLru<BitmapSource> memory = new(128, 64L * 1024 * 1024, TimeSpan.FromMinutes(5));
    private static readonly ConcurrentDictionary<string, Lazy<Task<BitmapSource>>> pending = new();
    private static readonly ImageDownloader downloader = new();
    private static readonly MemoryLru<byte[]> rawMemory = new(64, 24L * 1024 * 1024, TimeSpan.FromMinutes(5));
    private static readonly ConcurrentDictionary<string, Lazy<Task<byte[]>>> downloads = new();
    private static long generation;
    public static async Task<BitmapSource> GetAsync(string url, int width, CancellationToken token)
    {
        if (!ImageDownloader.ValidUrl(url)) throw new InvalidOperationException("A képlink nem érvényes.");
        width = Math.Clamp(width, 64, 1600);
        var version = Volatile.Read(ref generation);
        var key = version + ":" + width + ":" + url;
        if (memory.TryGet(key, out var cached)) return cached!;
        var work = pending.GetOrAdd(key, _ => new Lazy<Task<BitmapSource>>(() => FetchAsync(key, url, width, version)));
        // Egy eltűnt bélyegkép megszakíthatja a saját várakozását, más képeket nem blokkol.
        return await work.Value.WaitAsync(token);
    }
    private static async Task<BitmapSource> FetchAsync(string key, string url, int width, long version)
    {
        try
        {
            using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(15));
            var bytes = await GetBytesAsync(url, version).ConfigureAwait(false);
            var image = await Task.Run(() => Decode(bytes, width), timeout.Token).ConfigureAwait(false);
            if (version == Volatile.Read(ref generation)) memory.Put(key, image, (long)image.PixelWidth * image.PixelHeight * 4);
            return image;
        }
        finally { pending.TryRemove(key, out _); }
    }
    private static Task<byte[]> GetBytesAsync(string url, long version)
    {
        var key = version + ":" + url;
        if (rawMemory.TryGet(key, out var cached)) return Task.FromResult(cached!);
        return downloads.GetOrAdd(key, _ => new Lazy<Task<byte[]>>(() => DownloadAsync(key, url, version))).Value;
    }
    private static async Task<byte[]> DownloadAsync(string key, string url, long version)
    {
        try
        {
            using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(15));
            var bytes = await downloader.DownloadAsync(url, timeout.Token).ConfigureAwait(false);
            if (version == Volatile.Read(ref generation)) rawMemory.Put(key, bytes, bytes.LongLength);
            return bytes;
        }
        finally { downloads.TryRemove(key, out _); }
    }
    private static BitmapSource Decode(byte[] bytes, int width)
    {
        using var stream = new MemoryStream(bytes, false);
        var decoder = BitmapDecoder.Create(stream, BitmapCreateOptions.DelayCreation, BitmapCacheOption.None);
        var frame = decoder.Frames[0];
        if (frame.PixelWidth < 1 || frame.PixelHeight < 1 || frame.PixelWidth > 20000 || frame.PixelHeight > 20000 || (long)frame.PixelWidth * frame.PixelHeight > 60000000)
            throw new InvalidOperationException("A kép felbontása túl nagy.");
        var target = Math.Max(1, Math.Min(Math.Min(width, frame.PixelWidth), (int)Math.Min(int.MaxValue, (long)1600 * frame.PixelWidth / frame.PixelHeight)));
        stream.Position = 0;
        var image = new BitmapImage();
        image.BeginInit(); image.CacheOption = BitmapCacheOption.OnLoad;
        image.DecodePixelWidth = target; image.StreamSource = stream; image.EndInit();
        image.Freeze();
        return image;
    }
    public static void Clear() { Interlocked.Increment(ref generation); memory.Clear(); rawMemory.Clear(); }
}
