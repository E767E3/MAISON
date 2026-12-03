using System.Windows;
using System.Windows.Controls;
namespace Maison.Admin;

// Újrahasznosított listaelemeknél a régi lekérés soha nem írja felül az új képet.
public sealed class RemoteImage : Image
{
    public static readonly DependencyProperty UrlProperty = DependencyProperty.Register(nameof(Url), typeof(string), typeof(RemoteImage), new PropertyMetadata("", Changed));
    public static readonly DependencyProperty DecodeWidthProperty = DependencyProperty.Register(nameof(DecodeWidth), typeof(int), typeof(RemoteImage), new PropertyMetadata(256, Changed));
    private static readonly DependencyPropertyKey StatusTextPropertyKey = DependencyProperty.RegisterReadOnly(nameof(StatusText), typeof(string), typeof(RemoteImage), new PropertyMetadata("Még nincs kép"));
    public static readonly DependencyProperty StatusTextProperty = StatusTextPropertyKey.DependencyProperty;
    public string Url { get => (string)GetValue(UrlProperty); set => SetValue(UrlProperty, value); }
    public int DecodeWidth { get => (int)GetValue(DecodeWidthProperty); set => SetValue(DecodeWidthProperty, value); }
    public string StatusText => (string)GetValue(StatusTextProperty);
    private CancellationTokenSource? loading;
    public RemoteImage()
    {
        Loaded += (_, _) => Start();
        Unloaded += (_, _) => { loading?.Cancel(); Source = null; };
    }
    private static void Changed(DependencyObject target, DependencyPropertyChangedEventArgs _) { var image = (RemoteImage)target; if (image.IsLoaded) image.Start(); }
    private void Start()
    {
        loading?.Cancel(); loading?.Dispose(); loading = new CancellationTokenSource();
        _ = LoadAsync(loading.Token);
    }
    private async Task LoadAsync(CancellationToken token)
    {
        Source = null;
        ToolTip = null;
        if (!ImageDownloader.ValidUrl(Url)) { SetValue(StatusTextPropertyKey, "Még nincs érvényes képlink"); return; }
        SetValue(StatusTextPropertyKey, "Kép betöltése…");
        try
        {
            var image = await ImageCache.GetAsync(Url, DecodeWidth, token);
            if (token.IsCancellationRequested) return;
            Source = image;
            SetValue(StatusTextPropertyKey, "");
        }
        catch (OperationCanceledException) { if (!token.IsCancellationRequested) SetValue(StatusTextPropertyKey, "A képbetöltés időtúllépés miatt megállt"); }
        catch (Exception ex)
        {
            if (token.IsCancellationRequested) return;
            SetValue(StatusTextPropertyKey, "A kép most nem érhető el");
            ToolTip = ex is System.Net.Http.HttpRequestException ? "Ellenőrizd az internetkapcsolatot és a képlinket." : ex.Message;
        }
    }
}
