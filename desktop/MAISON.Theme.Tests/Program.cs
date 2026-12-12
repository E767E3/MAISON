using System.IO;
using System.Reflection;
using System.Text.Json.Nodes;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Threading;
using Maison.Admin;

internal static class Program
{
 [STAThread]
 public static void Main(string[] args)
 {
  try { Run(args); } catch(Exception e) { Console.Error.WriteLine(e); Environment.Exit(1); }
 }
 private static void Run(string[] args)
 {
  if(args.Length!=1)throw new Exception("Használat: <tesztkimeneti-mappa>");
  var output=Path.GetFullPath(args[0]);Directory.CreateDirectory(output);var settings=Path.Combine(output,"theme-settings.json");
  var app=new Application();app.Resources.MergedDictionaries.Add(new ResourceDictionary { Source=new Uri("pack://application:,,,/MAISON.Admin;component/ThemeStyles.xaml") });app.ShutdownMode=ShutdownMode.OnExplicitShutdown;
  int checks=0;
  void Check(bool value,string label){if(!value)throw new Exception(label);Console.WriteLine($"OK {++checks}: {label}");}
  void Flush(){var frame=new DispatcherFrame();var timer=new DispatcherTimer(DispatcherPriority.Send){Interval=TimeSpan.FromMilliseconds(100)};timer.Tick+=(_,_)=>{timer.Stop();frame.Continue=false;};timer.Start();Dispatcher.PushFrame(frame);}
  string ColorOf(string key)=>((SolidColorBrush)app.Resources[key]).Color.ToString();
  void Save(FrameworkElement element,string name){element.Measure(new Size(1440,940));element.Arrange(new Rect(0,0,1440,940));element.UpdateLayout();Flush();var image=new RenderTargetBitmap(1440,940,96,96,PixelFormats.Pbgra32);image.Render(element);var encoder=new PngBitmapEncoder();encoder.Frames.Add(BitmapFrame.Create(image));using var file=File.Create(Path.Combine(output,name));encoder.Save(file);}
  File.WriteAllText(settings,"invalid-json");ThemeManager.Initialize(settings);Flush();
  Check(!ThemeManager.IsDark&&ColorOf("BackgroundBrush")=="#FFEEE8DD","Hibás helyi beállításnál világos krémtéma indul");
  var window=new MainWindow();var root=(FrameworkElement)window.Content;var email=(TextBox)window.FindName("Email");email.Text="megmarado@example.test";
  Save(root,"wpf38-login-light.png");
  var brush=(SolidColorBrush)app.Resources["Muted"];
  ThemeManager.Apply(true);Flush();
  Check(ThemeManager.IsDark&&ColorOf("BackgroundBrush")=="#FF101C18","Sötét háttér a webes palettával egyezik");
  Check(brush.Color.ToString()=="#FFB4BDB4","A meglévő brushreferencia is követi az új témát");
  Check(((SolidColorBrush)email.Background).Color.ToString()=="#FF22352C","A meglévő beviteli mező háttere frissül");
  Check(email.Text=="megmarado@example.test","Témaváltás nem törli a beírt adatot");
  Check(((Button)window.FindName("ThemeToggleButton")).Content.ToString()!.Contains("Világos"),"A kapcsoló következő művelete helyesen feliratozott");
  Save(root,"wpf38-login-dark.png");ThemeManager.Apply(false);Flush();
  Check(ColorOf("TextBrush")=="#FF253B31"&&ColorOf("AccentBrush")=="#FF294D3D","Visszaváltás helyreállítja a világos szöveget és gombszínt");
  ThemeManager.Apply(true);ThemeManager.Apply(false,false);ThemeManager.Initialize(settings);Flush();
  Check(ThemeManager.IsDark,"A mentett sötét beállítás újra betölthető");
  var login=(UIElement)window.FindName("LoginPanel");login.Visibility=Visibility.Collapsed;
  ((UIElement)window.FindName("Workspace")).Visibility=Visibility.Visible;((UIElement)window.FindName("CollectionArea")).Visibility=Visibility.Collapsed;((UIElement)window.FindName("DashboardArea")).Visibility=Visibility.Visible;
  typeof(MainWindow).GetMethod("BuildStudioDashboard",BindingFlags.Instance|BindingFlags.NonPublic)!.Invoke(window,new object?[]{JsonNode.Parse("{\"uj_rendelesek\":4,\"megvalaszolatlan\":2,\"aktiv_foglalasok\":8,\"demo_osszeg\":1945000,\"nepszeru\":[{\"nev\":\"City Escape\",\"db\":3}],\"naplo\":[]}")});
  Save(root,"wpf38-dashboard-dark.png");ThemeManager.Apply(false);Flush();Save(root,"wpf38-dashboard-light.png");
  var dashboard=(StackPanel)window.FindName("DashboardContent");var grid=(System.Windows.Controls.Primitives.UniformGrid)dashboard.Children[0];var card=(Border)grid.Children[0];
  Check(!ThemeManager.IsDark&&((SolidColorBrush)card.Background).Color.ToString()=="#FFF6F0E5","Az áttekintő meglévő kártyái is világosra váltanak");
  var viewer=new ImageViewerWindow(Array.Empty<string>(),0,"Galériateszt");ThemeManager.Apply(true,false);Flush();Check(((SolidColorBrush)viewer.Background).Color.ToString()=="#FF101C18","A galéria is követi a közös témát");
  viewer.Close();window.Close();app.Shutdown();Console.WriteLine($"WPF téma: {checks} sikeres ellenőrzés és négy renderelt nézet.");
 }
}

