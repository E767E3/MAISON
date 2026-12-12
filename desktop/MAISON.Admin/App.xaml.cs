using System.Windows;
namespace Maison.Admin;
public partial class App : Application
{
    protected override void OnStartup(StartupEventArgs e)
    {
        ThemeManager.Initialize();
        base.OnStartup(e);
        new MainWindow().Show();
    }
}
