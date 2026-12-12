# MAISON 3.8 – vendégenkénti kollekció és közös WPF-arculat

## Frissítés 3.7-ről

1. Állítsd le a Node szervert és a WPF-et. Készíts mentést a projektmappáról és az adatbázisról.
2. Másold be az új projektet; saját `.env` és WPF `db.env` fájlodat őrizd meg. `npm install`, majd `npm start`; a böngészőben Ctrl+F5.
3. A teljes új Windows-admincsomagot csomagold ki, a saját `db.env` fájlodat másold az új EXE mellé. Ne csak az EXE-t cseréld, a kísérő fájlok is kellenek.
4. A 3.7-ről frissítéshez nincs új SQL-migráció: ugyanazokat a `nem` mezőket használjuk. Új telepítésnél vagy régebbi verzióról továbbra is az egyetlen `database/maison.sql` import szükséges; saját adatokról előbb teljes phpMyAdmin-exportot készíts.

A statikus fájlok a `public` mappában, a képlinkek az SQL-ben maradtak. A WPF továbbra is közvetlen MySql.Data adatkezeléssel dolgozik. Az új témabeállítás nem tartalmaz adatbázisjelszót vagy felhasználói munkamenetet.

## 1. Női és férfi ruhák, ékszerek

A csomag és a Saját élmény oldalon minden vendég nemválasztása a saját ruházati és ékszerlistáját szűri. Nő esetén kizárólag `nem='no'`, férfi esetén kizárólag `nem='ferfi'` címkéjű, aktív tételek szerepelnek. A kért szigorú szűrés az uniszex darabokat sem keveri ezekbe a listákba. Az uniszex katalóguscímke a WPF-ben és az általános kollekcióböngészésnél továbbra is létezik.

Amíg nincs kiválasztva a vendég neme, a ruházat és ékszer mező letiltott, és az Előbb válassz nemet felirat segít. Nemváltáskor a korábbi, már nem megfelelő ruházat és ékszer törlődik; a ruhaméret megmarad. A megfelelő választást megőrizzük ismételt renderelés, vendégszámváltozás és nyelvváltás közben.

A hiányos vendégkártya felirata jelzi, hogy még választani kell. A lépés ellenőrzése nem engedi a hiányos mezőkkel folytatni. A teljes ár helyén gondolatjel és magyarázat jelenik meg, amíg nincs minden vendégnek neme, ruhája és ékszere; egy hiányzó választás így nem látszik kész, olcsóbb ajánlatnak. A képes előnézet is az űrlap ellenőrzése után nyílik meg.

A második vendég női választása nem változtatja meg az első vendég férfi választását. A vendégmásolás először a megfelelő nemhez tartozó listát készíti elő, utána tölti vissza az átmásolt ruhát, méretet és ékszert. A kosárszerkesztő, a mentett összeállítás és a csomagból saját összeállításba történő átvitel is a szűrt listákba tölt vissza.

A saját összeállító képes ruha- és ékszerkollekciója az első vendég nemét követi. Emiatt a kollekciós nemválasztó ilyenkor rögzített; másik vendég öltözékét a saját vendégkártyáján választhatod. A globális képkártya kiválasztása az első vendég ruháját/ékszerét módosítja. A vendégkártyán történő elsővendég-választást a globális alapválasztás és az árösszesítő is követi.

## 2. Szerveres ellenőrzés

A `services/experience-service.js` az aktív ruhák és ékszerek `nem` mezőjét is lekéri. A vendégenként küldött `vendeg_ruhazat` lista minden elemét összepárosítja az azonos sorszámú `vendegek` értékkel. Férfi/női vendégnél a két katalógustétel címkéjének is egyeznie kell. A hiba a vendég sorszámát is megadja.

Ez az ellenőrzés árajánlatnál, kosárba helyezésnél, kosármódosításnál, mentett összeállításnál és a pénztár újraellenőrzésénél is érvényes. Hibás kosármódosítás után a régi rekord megmarad. A korábbi, egymásnak ellentmondó nem/ruha/ékszer párosítást tartalmazó kosártételt szerkeszteni kell, megfelelő új választással.

A régi, vendégenkénti ruházati lista nélküli kérések kompatibilitási útja megmaradt. Az új webes felület minden vendégre férfi/nő választást és külön ruházati listát küld. A korábban elmentett rendelési pillanatképeket és PDF-eket nem írjuk át visszamenőleg.

## 3. WPF világos és sötét mód

A program tetején mindig elérhető a témaváltó, már belépés előtt is. A gomb felirata a következő műveletet mutatja: Sötét mód vagy Világos mód. A belépés, az oldalsáv, a katalóguskártyák, a beviteli mezők, a legördülők, az áttekintő, a galéria és a görgetősávok a közös arculatot követik.

A színek a frontend `public/atelier.css` palettájával egyeznek:

| Szerep | Világos | Sötét |
| --- | --- | --- |
| Háttér | #EEE8DD | #101C18 |
| Kártya | #F6F0E5 | #182722 |
| Másodlagos felület | #E4DDCE | #22352C |
| Szöveg | #253B31 | #F0E9DC |
| Másodlagos szöveg | #62695E | #B4BDB4 |
| Fő gomb | #294D3D | #D3B88B |
| Kiemelő szöveg | #79603D | #DFC99F |

A frontend áttetsző keretszínét a WPF eltérő hexformátumára alakítjuk: CSS #RRGGBBAA, WPF #AARRGGBB. A világos mód krémszínű, nem vakító fehér. A sötét mód mélyzöld felületeket és arany részleteket használ.

Témaváltáskor az alkalmazás nem építi újra az adatlapot és nem jelentkeztet ki. A beírt mezők, kijelölt rekord és képek megmaradnak. A futás közben létrehozott dashboardkártyák és szövegek is dinamikus erőforrásokat használnak, ezért újranyitás nélkül váltanak színt.

## 4. Téma mentése

A beállítás Windows-felhasználónként az `%LOCALAPPDATA%/MAISON/admin-settings.json` fájlba kerül, kizárólag egy `theme` mezővel. A következő indítás ezt tölti vissza. Hiányzó vagy hibás JSON esetén világos móddal indul. Ha a beállításfájl nem írható, a téma az aktuális munkamenetben akkor is megváltozik, és az állapotsor jelzi a mentési gondot.

A weboldal és a WPF külön-külön jegyzi meg a témaválasztást; azonos palettát használnak. A témaválasztás nem módosítja az SQL-t vagy a `db.env` fájlt. A JSON helyi beállításfájl, nem a képek vagy a katalógus tárolója.

## 5. Források és tesztek

- Frontend: `public/journey.js`, `comfort.js`, `experience.js`, `salon.js`, `i18n.js` és `locales/en.json`.
- Szerver: `services/experience-service.js` kollekcióellenőrzés.
- WPF: `ThemeManager.cs`, `ThemeStyles.xaml`, `ThemeWindow.cs`, `App.xaml`, `App.xaml.cs`, `MainWindow.xaml` és a dashboard kapcsolódó kódja.
- Új API-teszt: `npm run test:wardrobe`; kizárólag elkülönített, test végű adatbázisnévvel futtatható.
- WPF-témateszt: `dotnet run --project desktop/MAISON.Theme.Tests -- <tesztkimeneti-mappa>`. Ez saját tesztbeállításfájlt és négy renderelt nézetet készít a megadott mappába, adatbázis nélkül.
- Ellenőrzési jegyzőkönyv: `ELLENORZES_3_8.md`.

Az alapadatokban a férfi/női/uniszex címkék a WPF-ben továbbra is szerkeszthetők. Új ruhánál és ékszernél állítsd be pontosan a kollekciót, mert a webes választók ebből szűrnek.
