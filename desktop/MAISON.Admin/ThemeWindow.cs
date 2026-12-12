using System.Windows;
namespace Maison.Admin;
public partial class MainWindow
{
    private void UpdateThemeButton() => ThemeToggleButton.Content = ThemeManager.IsDark ? "☀  Világos mód" : "☾  Sötét mód";
    private void ThemeToggle_Click(object sender, RoutedEventArgs e)
    {
        ThemeManager.Apply(!ThemeManager.IsDark);
        if(ThemeManager.LastSaveError != null) Status.Text=ThemeManager.LastSaveError;
    }
}
