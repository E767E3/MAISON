using System.Windows;
using System.Windows.Input;
namespace Maison.Admin;
public partial class ImageViewerWindow : Window
{
    private readonly IReadOnlyList<string> pictures;
    private int index;
    public ImageViewerWindow(IReadOnlyList<string> pictures, int selected, string title)
    {
        InitializeComponent(); this.pictures = pictures; index = Math.Clamp(selected, 0, Math.Max(0, pictures.Count - 1));
        Caption.Text = title; Previous.IsEnabled = Next.IsEnabled = pictures.Count > 1; UpdateImage();
    }
    private void UpdateImage()
    {
        if (pictures.Count == 0) return;
        FullImage.Url = pictures[index]; Counter.Text = $"{index + 1} / {pictures.Count}";
    }
    private void Move(int offset) { if (pictures.Count > 0) { index = (index + offset + pictures.Count) % pictures.Count; UpdateImage(); } }
    private void Previous_Click(object sender, RoutedEventArgs e) => Move(-1);
    private void Next_Click(object sender, RoutedEventArgs e) => Move(1);
    private void Close_Click(object sender, RoutedEventArgs e) => Close();
    private void Window_KeyDown(object sender, KeyEventArgs e)
    {
        if (e.Key == Key.Escape) { Close(); e.Handled = true; }
        if (e.Key == Key.Left) { Move(-1); e.Handled = true; }
        if (e.Key == Key.Right) { Move(1); e.Handled = true; }
    }
}
