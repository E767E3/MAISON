using System.Net;
using System.Net.Http;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
namespace Maison.Admin;

public sealed class ApiClient : IDisposable
{
    private readonly HttpClient client;
    public ApiClient(Uri address)
    {
        var handler = new HttpClientHandler { CookieContainer = new CookieContainer(), AllowAutoRedirect = false, AutomaticDecompression = DecompressionMethods.GZip | DecompressionMethods.Deflate };
        client = new HttpClient(handler) { BaseAddress = address, Timeout = TimeSpan.FromSeconds(15) };
    }
    public async Task<JsonNode?> CallAsync(string route, HttpMethod? method = null, JsonObject? body = null, CancellationToken token = default)
    {
        using var request = new HttpRequestMessage(method ?? HttpMethod.Get, route);
        if (body != null) request.Content = JsonContent.Create(body);
        using var response = await client.SendAsync(request, token).ConfigureAwait(false);
        var json = JsonNode.Parse(await response.Content.ReadAsStringAsync(token).ConfigureAwait(false));
        if (!response.IsSuccessStatusCode || json?["success"]?.GetValue<bool>() != true)
            throw new InvalidOperationException(json?["error"]?.ToString() ?? $"HTTP hiba: {(int)response.StatusCode}");
        return json?["data"];
    }
    public void Dispose() => client.Dispose();
}
