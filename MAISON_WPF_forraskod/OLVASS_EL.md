# MAISON Studio 3.1 – teljes WPF-forráskód

Ez ugyanaz a C#- és XAML-forráskód, amelyből a legutóbb átadott MAISON Studio 3.1 Windows adminprogram készült. Szabadon megnézheted és módosíthatod. A csomag a teljes WPF projektet, a képfájlok helyett használt URL-es képkezelést, a beépített MAISON ikont és a kapcsolódó teszteket is tartalmazza.

## Megnyitás Visual Studióban

1. A ZIP-et teljes egészében csomagold ki.
2. Nyisd meg a **MAISON.Studio.sln** fájlt. Közvetlenül a `MAISON.Admin/MAISON.Admin.csproj` fájl is megnyitható.
3. A projekthez **.NET 10 SDK** és .NET 10-et támogató Visual Studio szükséges, a **.NET asztali fejlesztés** munkaterheléssel. A forrás `net10.0-windows` célkeretrendszert használ.
4. A Solution Explorerben jobb kattintás a **MAISON.Admin** projekten → **Set as Startup Project** / **Beállítás indítási projektként**.
5. Indítás: **F5**. A WPF grafikus felület futtatásához Windows kell.

Ha nem töltődik be a projekt, ellenőrizd a .NET 10 SDK meglétét (`dotnet --list-sdks`) és a Visual Studio .NET 10-támogatását. A célkeretrendszert ne írd át találomra régebbi verzióra.

## Melyik fájlban mit találsz?

| Fájl | Feladat |
|---|---|
| `MAISON.Admin/MainWindow.xaml` | A bejelentkezőképernyő, oldalsáv, képes lista, szerkesztő és galéria kinézete |
| `MAISON.Admin/MainWindow.xaml.cs` | Belépés, keresés, szűrés, kategóriaváltás, létrehozás, szerkesztés, törlés, előnézet és API-adatgyorsítótár |
| `MAISON.Admin/App.xaml` | Közös színek, gombok, mezők és vezérlők stílusai |
| `MAISON.Admin/App.xaml.cs` | A WPF alkalmazás belépési osztálya |
| `MAISON.Admin/ApiClient.cs` | HTTP-kommunikáció a Node szerverrel és munkamenetsüti kezelése |
| `MAISON.Admin/CatalogRecord.cs` | A listában megjelenő rekordok és az adatbázisból kapott galérialinkek feldolgozása |
| `MAISON.Admin/RemoteImage.cs` | Háttérben betöltődő képvezérlő és hibaállapotok |
| `MAISON.Admin/ImageDownloader.cs` | HTTP-képletöltés, méretkorlát és párhuzamossági korlát |
| `MAISON.Admin/ImageCache.cs` | Képek átméretezése, közös letöltése és memória-gyorsítótára |
| `MAISON.Admin/MemoryLru.cs` | Méretben és időben korlátozott memória-gyorsítótár |
| `MAISON.Admin/ImageViewerWindow.xaml` | A nagyított galéria felülete |
| `MAISON.Admin/ImageViewerWindow.xaml.cs` | Galérialapozás, nyílbillentyűk és Esc kezelése |
| `MAISON.Admin/Assets/maison.ico` | A program és az ablak több felbontású MAISON ikonja |
| `MAISON.Admin/Assets/maison.png` | A felületen megjelenő MAISON embléma |
| `MAISON.Admin/MAISON.Admin.csproj` | Keretrendszer, WPF-beállítások, verzió és ikon-erőforrások |
| `MAISON.Admin.Tests/Program.cs` | A képkezelés és gyorsítótár húsz önálló ellenőrzése |
| `MAISON.Admin.Tests/MAISON.Admin.Tests.csproj` | A tesztprogram projektje, a valódi forrásfájlokra hivatkozva |
| `build.ps1` | Windows x64 kiadás és letölthető ZIP készítése |

## Kapcsolódás a webes projekthez

A WPF program a Node szerver HTTP API-ját használja. Az adatbázist a Node szerver éri el a saját `.env` beállításaival; adatbázisjelszót nem kell a WPF kódba beírni.

1. Indítsd el a XAMPP MySQL-t.
2. A teljes MAISON webes projekt gyökerében futtasd: `npm start`.
3. Regisztrálj egy fiókot a weboldalon, ha még nincs.
4. Ugyanott, a **webes projekt** CMD-jében: `npm run admin -- sajat@email.hu`.
5. A WPF alkalmazásban szervercím: `http://localhost:3000`, majd az admin e-mail és jelszó.

A Node szerver, SQL és frontend a korábban átadott `MAISON_frontend.zip` teljes projektcsomagban található. A WPF-forráscsomag önmagában nem indít adatbázist vagy Node szervert. A meglévő 3.0-s adatbázishoz a WPF 3.1 miatt nem kell új SQL-import.

## Fordítás és tesztek CMD-ből

Ebben a forrásmappában:

```bat
dotnet build MAISON.Admin/MAISON.Admin.csproj -c Release
dotnet run --project MAISON.Admin.Tests/MAISON.Admin.Tests.csproj -c Release
```

A tesztprogram konzolos, nem indít WPF ablakot. A letöltési és gyorsítótár-logikát ellenőrzi. A grafikus felület natív Windows alatti kézi próbája ettől külön szükséges.

Windows x64, saját futtatókörnyezetet tartalmazó kiadás:

```bat
powershell -NoProfile -ExecutionPolicy Bypass -File build.ps1
```

Kimenet: `publish/` mappa és `MAISON_Admin_Windows.zip`. Az oldali adminletöltés frissítéséhez ezt a ZIP-et másold a webes projekt `downloads/` mappájába. A működéshez a kiadás teljes mappája szükséges, nem csak az EXE.

A katalógusképek az adatbázisban tárolt URL-ekről töltődnek, és csak memóriában gyorsítótárazódnak. A saját MAISON alkalmazásikon beépített arculati erőforrás.
