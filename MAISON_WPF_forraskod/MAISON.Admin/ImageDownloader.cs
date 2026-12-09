using System.IO;
using System.Net;
using System.Net.Http;
namespace Maison.Admin;

// Külön HTTP kliens: a MAISON munkamenetsütije nem kerül a külső képszolgáltatóhoz.
public sealed class ImageDownloader : IDisposable
{
    public const int MaximumBytes = 12 * 1024 * 1024;
    private readonly HttpClient client;
    private readonly SemaphoreSlim slots = new(4);
    public ImageDownloader(HttpMessageHandler? handler = null)
    {
        handler ??= new HttpClientHandler { UseCookies = false, MaxAutomaticRedirections = 4, AutomaticDecompression = DecompressionMethods.GZip | DecompressionMethods.Deflate };
        client = new HttpClient(handler) { Timeout = TimeSpan.FromSeconds(12) };
        client.DefaultRequestHeaders.UserAgent.ParseAdd("MAISON-Studio/3.1");
        client.DefaultRequestHeaders.Accept.ParseAdd("image/jpeg,image/png,image/bmp,image/gif;q=0.8,*/*;q=0.1");
    }
    public static bool ValidUrl(string? value) => value?.Length <= 2048 && Uri.TryCreate(value, UriKind.Absolute, out var uri)
        && (uri.Scheme == "http" || uri.Scheme == "https") && string.IsNullOrEmpty(uri.UserInfo);
    public async Task<byte[]> DownloadAsync(string url, CancellationToken token)
    {
        if (!ValidUrl(url)) throw new InvalidOperationException("Teljes HTTP/HTTPS képlink szükséges.");
        await slots.WaitAsync(token);
        try
        {
            using var response = await client.GetAsync(url, HttpCompletionOption.ResponseHeadersRead, token).ConfigureAwait(false);
            response.EnsureSuccessStatusCode();
            if (response.Content.Headers.ContentLength > MaximumBytes) throw new InvalidOperationException("A kép meghaladja a 12 MB-os méretkorlátot.");
            if (response.Content.Headers.ContentType?.MediaType is string type && !type.StartsWith("image/", StringComparison.OrdinalIgnoreCase) && type != "application/octet-stream")
                throw new InvalidOperationException("A link nem képre mutat.");
            await using var input = await response.Content.ReadAsStreamAsync(token).ConfigureAwait(false);
            using var output = new MemoryStream();
            var buffer = new byte[16384];
            int read;
            while ((read = await input.ReadAsync(buffer, token).ConfigureAwait(false)) != 0)
            {
                if (output.Length + read > MaximumBytes) throw new InvalidOperationException("A kép meghaladja a 12 MB-os méretkorlátot.");
                await output.WriteAsync(buffer.AsMemory(0, read), token).ConfigureAwait(false);
            }
            return output.ToArray();
        }
        finally { slots.Release(); }
    }
    public void Dispose() => client.Dispose();
}
