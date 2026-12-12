using System.Globalization;
using System.Text.Json.Nodes;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Media;
namespace Maison.Admin;

public partial class MainWindow
{
    private void BuildStudioDashboard(JsonNode? data)
    {
        DashboardContent.Children.Clear();
        var cards=new UniformGrid { Columns=2,Margin=new Thickness(0,0,0,22) };
        foreach(var (key,title,suffix) in new[] {("uj_rendelesek","ÚJ RENDELÉSEK",""),("megvalaszolatlan","VÁLASZRA VÁRÓ ÜZENETEK",""),("aktiv_foglalasok","AKTÍV / JÖVŐBELI FOGLALÁSOK",""),("demo_osszeg","DEMÓ RENDELÉSEK ÖSSZÉRTÉKE"," Ft")})
        {
            var content=new StackPanel();var label=new TextBlock {Text=title,FontSize=10};label.SetResourceReference(TextBlock.ForegroundProperty,"AccentTextBrush");content.Children.Add(label);
            var number=decimal.TryParse(data?[key]?.ToString(),out var value)?value.ToString("N0",CultureInfo.GetCultureInfo("hu-HU")):"0";
            content.Children.Add(new TextBlock {Text=number+suffix,FontFamily=new FontFamily("Georgia"),FontSize=34,Margin=new Thickness(0,15,0,5),TextWrapping=TextWrapping.Wrap});
            var card=new Border {BorderThickness=new Thickness(1),CornerRadius=new CornerRadius(14),Padding=new Thickness(24),Margin=new Thickness(0,0,16,16),Child=content};card.SetResourceReference(Border.BackgroundProperty,"SurfaceBrush");card.SetResourceReference(Border.BorderBrushProperty,"LineBrush");cards.Children.Add(card);
        }
        DashboardContent.Children.Add(cards);
        DashboardContent.Children.Add(new TextBlock {Text="A megjelenített összegek demóadatok, nem tényleges bevételek. Az aktív foglalások számába a jövőbeli, le nem mondott tételek is beletartoznak.",TextWrapping=TextWrapping.Wrap,Margin=new Thickness(0,0,0,28)});
        void Heading(string text)=>DashboardContent.Children.Add(new TextBlock {Text=text,FontFamily=new FontFamily("Georgia"),FontSize=26,Margin=new Thickness(0,10,0,18)});
        Heading("Népszerű élmények");
        if(data?["nepszeru"] is JsonArray popular && popular.Count>0)
            foreach(var item in popular) DashboardContent.Children.Add(new TextBlock {Text=$"{item?["nev"]}   ·   {item?["db"]} rendelési tétel",FontSize=14,Margin=new Thickness(0,0,0,14),TextWrapping=TextWrapping.Wrap});
        else DashboardContent.Children.Add(new TextBlock {Text="Még nincs összesíthető rendelés.",Foreground=(Brush)FindResource("Muted")});
        Heading("Legutóbbi adminműveletek");
        if(data?["naplo"] is JsonArray log && log.Count>0)
            foreach(var item in log) DashboardContent.Children.Add(new TextBlock {Text=$"{item?["letrehozva"]}   {item?["admin_email"]}\n{item?["muvelet"]} · {item?["tabla"]} · #{item?["rekord_azonosito"]}",FontSize=12,Margin=new Thickness(0,0,0,16),TextWrapping=TextWrapping.Wrap});
        else DashboardContent.Children.Add(new TextBlock {Text="Még nincs naplózott adminművelet.",Foreground=(Brush)FindResource("Muted")});
        void BindText(System.Windows.DependencyObject parent)
        {
            for(int i=0;i<VisualTreeHelper.GetChildrenCount(parent);i++)
            {
                var child=VisualTreeHelper.GetChild(parent,i);
                if(child is TextBlock block)block.SetResourceReference(TextBlock.ForegroundProperty,block.FontSize==10?"AccentTextBrush":block.FontSize==13?"MutedBrush":"TextBrush");
                BindText(child);
            }
        }
        DashboardContent.UpdateLayout();BindText(DashboardContent);
    }
}
