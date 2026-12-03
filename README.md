# MAISON 3.1

Magyar nyelvű iskolai projekt: prémium apartman, autó, ruhatár és ékszer egy csomagban. Express + dotenv + MySQL/MariaDB, HTML/CSS/JavaScript frontend és külön C# WPF adminprogram. A pénztár kizárólag demó: pénzlevonást, e-mailt és valódi kapacitásfoglalást nem indít.

## Gyors indítás Windows / XAMPP alatt

1. Csomagold ki a projektet. A `server.js` és a `package.json` a projekt gyökerében legyen.
2. Indítsd el a XAMPP MySQL szolgáltatását. A phpMyAdminhoz az Apache is kell.
3. Nyisd meg a phpMyAdmint: `http://localhost/phpmyadmin`.
4. Új telepítésnél importáld a `database/maison.sql` fájlt. Létrehozza a `maison_projekt` adatbázist, a kínálatot, a képlinkeket és az új kosártáblákat.
5. A meglévő 2.2-es adatbázis frissítéséhez csak a `database/maison_3_migracio.sql` fájlt importáld. A meglévő fiókok, kedvencek, érdeklődések és kínálati rekordok megmaradnak. Korábbi, galéria nélküli verziónál előbb a `galeria_migracio.sql` szükséges. Frissítés előtt készíts saját adatbázismentést.
6. A gyökérben lévő `.env` adatait igazítsd a XAMPP beállításaihoz. Az alap helyi konfiguráció:

```dotenv
PORT=3000
HOST=127.0.0.1
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=maison_projekt
```

7. A projekt gyökerében nyiss CMD-t, majd:

```bat
npm install
npm start
```

8. A böngészőben: `http://localhost:3000`. Ne fájlként vagy Live Serverrel nyisd meg a HTML-t, mert az API-t a Node szerver szolgálja ki.

Node.js 20.19 vagy újabb szükséges. A `node_modules` nem része a ZIP-nek, az `npm install` hozza létre. A bcrypt natív csomagja az elterjedt Windows x64 környezethez előre fordított modult tartalmaz.

A frissítés CMD-ből is futtatható: `npm run db:migrate-v3`. Az új adatbázis teljes importja: `npm run db:import`. Az importok a `maison_projekt` névvel dolgoznak; más névnél az SQL `USE`/`CREATE DATABASE` sorait is módosítani kell.

## MAISON Studio 3.1 – képes WPF admin

A 3.1-es változás a WPF alkalmazást érinti. A korábbi 3.0-s adatbázishoz új SQL-frissítés nem szükséges. A szerver `downloads/MAISON_Admin_Windows.zip` fájlját cseréld a mellékelt új változatra, ha az oldalról is ezt szeretnéd letölteni. A régi WPF programot zárd be, az új ZIP-et teljes egészében csomagold ki, és abból indítsd a `MAISON.Admin.exe` fájlt. Ne csak az EXE-t másold át.

Az új felület MAISON színvilágot, külön bejelentkezőképernyőt, kártyás listát, keresést és kategóriaszűrőt kapott. Az EXE, az ablak és a tálca saját, több felbontású MAISON M monogramos ikont használ.

A listában bélyegképek jelennek meg. A szerkesztőben látható a borítókép és a többi kép; bélyegképpel, előző/következő gombbal választhatsz. A Nagyítás gomb külön ablakot nyit, amelyben a bal/jobb nyíllal is lapozhatsz, Esc-pel bezárhatsz. Csomag szerkesztésekor a kiválasztott apartman, autó, ruhatár és ékszer képei együtt szerepelnek a galériában. Képlink beillesztésekor az előnézet rövid gépelési szünet után frissül. A mentéshez továbbra is kattints a mentés gombra.

Gyorsabb működést segítő változások:

- A képek letöltése és méretezése háttérben történik; az API-betöltés nem vár a képekre.
- Legfeljebb négy párhuzamos képletöltés fut. Az azonos URL párhuzamos kérései közös letöltést használnak.
- A bélyegkép, az előnézet és a nagyított kép a megjelenítéshez igazodó felbontással készül.
- Memóriában tárolt gyorsítótár: legfeljebb 64 MB dekódolt kép és 24 MB letöltött képadat, ötperces lejárattal. A képekhez nem készül lemezes gyorsítótár.
- A listában csak a látható elemek felülete készül el, görgetéskor a lista újrahasználja az elemeket.
- A kínálati listák legfeljebb 60 másodpercig, az érdeklődések és rendelések 20 másodpercig használhatók újra memóriából. A Frissítés gomb újra lekéri az adatokat és a képeket.
- A csomagválasztó négy összetevőlistája párhuzamosan töltődik be.
- Kijelentkezéskor a gyorsítótár ürül. A még nem mentett szerkesztést a program jelzi.

A képekhez internet és érvényes HTTP/HTTPS URL kell. A hagyományos JPEG, PNG, BMP és GIF képformátumok használhatók; az animált képek első képkockája látszik. Hibás vagy túl nagy kép esetén jelzés jelenik meg, a program többi része használható marad. A letöltési korlát képenként 12 MB. Az alkalmazásikon beágyazott erőforrás, a kínálati képek továbbra is az SQL-ben tárolt linkekről töltődnek.

Az új forrásfájlok: `RemoteImage.cs`, `ImageCache.cs`, `ImageDownloader.cs`, `MemoryLru.cs`, `CatalogRecord.cs`, `ImageViewerWindow.xaml` és a hozzájuk tartozó C# kód. A képkezelés és a gyorsítótár önálló tesztjei:

```bat
dotnet run --project desktop/MAISON.Admin.Tests/MAISON.Admin.Tests.csproj -c Release
```

A natív WPF felület működésének végső ellenőrzését Windows alatt kell elvégezni. A sebesség a hálózattól és a használt géptől is függ; a változásokhoz nem állítunk mért százalékos gyorsulást.

## Bejelentkezés és bcrypt

A regisztráció új bcrypt hash-t készít 12-es költségtényezővel. A jelszó legalább 8 karakter, legfeljebb 72 UTF-8 bájt lehet; például egy ékezetes karakter több bájtot is foglalhat. A korlátot a szerver is ellenőrzi, ezért nincs csendes jelszócsonkolás.

A `server.js` a `services/passwords.js` függvényeit használja. Az új jelszavak tárolása és ellenőrzése `bcrypt.hash` / `bcrypt.compare` hívással történik. A `crypto` a szerverben véletlen munkamenettokenekhez és azok SHA-256 lenyomatához marad használatban, nem új jelszóhash előállítására.

A korábbi `só:scrypt_hash` formátumú fiók a következő sikeres belépéskor bcryptre áll át. A régi algoritmus csak ehhez a kompatibilitási ellenőrzéshez marad a külön modulban. A ritka, korábban 72 bájtnál hosszabb jelszó esetén a belépés helyi jelszócserét kér. Ilyenkor a projekt CMD-jében:

```bat
npm run password -- sajat@email.hu
```

Az új jelszót a program interaktívan kéri, és nem jeleníti meg. A fiók korábbi munkameneteit lezárja. E-mailes jelszó-visszaállítás nincs a projektben.

## Külön WPF adminprogram

A webes szerkesztő megszűnt. A `kezelo.html` és `kezelo.js` nem része a frontendnek.

1. Regisztrálj egy fiókot a weboldalon.
2. A szerver projektmappájában CMD-ből adj neki adminjogot:

```bat
npm run admin -- sajat@email.hu
```

3. Jelentkezz be a weboldalon, nyisd meg a **Fiókom** oldalt. Admin fióknál megjelenik a **WPF adminprogram letöltése · Windows** hivatkozás. Ha már be voltál lépve az előléptetéskor, frissítsd az oldalt.
4. A letöltött ZIP-et teljes egészében csomagold ki, majd indítsd a `MAISON.Admin.exe` fájlt. A mellékelt DLL-eket tartsd mellette.
5. A WPF programban is jelentkezz be az admin fiókkal. A szervercím alapból `http://localhost:3000`.

A kész Windows x64 csomag a `downloads/MAISON_Admin_Windows.zip` fájlban is megtalálható. Saját .NET futtatókörnyezetet tartalmaz, ezért a felhasználó gépén nem szükséges fejlesztői SDK. A Node szerver és a XAMPP MySQL továbbra is fusson.

A letöltési végpont: `GET /api/admin/letoltes`. Minden kérésnél ellenőrzi az adminszerepet, a HEAD kérést is. A ZIP nincs a `public` mappában, a `/downloads/...` URL nem szolgálja ki. Maga az alkalmazás nem ad adminjogot: minden módosító API-híváshoz admin munkamenet szükséges.

A WPF alkalmazásban:

- apartmanok, autók, ruhatárak és ékszerek listázása, létrehozása, szerkesztése, törlése;
- kategória, napi ár és aktív/inaktív állapot kezelése;
- apartman helyszínének és férőhelyének megadása;
- borítókép és több galériakép URL-jének felvétele;
- csomagok létrehozása a négy összetevő kiválasztásával;
- érdeklődések és demó rendelések részleteinek olvasása.

Hivatkozott rekord törlését az adatbázis megakadályozza; ilyenkor állítsd inaktívra. A program HTTP API-n kommunikál, adatbázisjelszót nem tartalmaz. A munkamenetsüti csak memóriában él. Kijelentkezés és normál ablakbezárás lezárja a munkamenetet.

Forrás: `desktop/MAISON.Admin/MAISON.Admin.csproj`. Újrafordításhoz .NET 10 SDK és Windows alatt:

```bat
npm run admin:build
```

Ez a `downloads/MAISON_Admin_Windows.zip` fájlt is újragenerálja. Visual Studióban .NET 10-et támogató verzió és a .NET asztali fejlesztés munkaterhelés szükséges. A mellékelt bináris lefordult; a WPF grafikus működését Windows alatt külön ellenőrizd, Linuxon nem futtatható.

## Személyre szabott érkezés

A csomagrészletező és a saját összeállító egyaránt tartalmazza:

- érkezés, távozás és 1–14 éjszaka; a dátumok és az éjszakaszám össze vannak kapcsolva;
- vendégszám az ingatlan férőhelyéig;
- vendégenként opcionális nem: nem adom meg, nő, férfi, egyéb;
- önálló érkezés, reptéri transzfer vagy a bérelt autó reptéri átvétele;
- opcionális járatszám / érkezési idő.

A férőhelyet, az érvényes dátumokat és a megadott opciókat a szerver ellenőrzi. Az opcionális nem nem befolyásolja az árat. A reptéri módok közül egy választható.

Demódíjak, foglalási összeállításonként egyszer:

| Érkezés | Díj |
|---|---:|
| Önálló | 0 Ft |
| Reptéri transzfer | 25 000 Ft |
| Bérelt autó a repülőtéren | 35 000 Ft |

A díjak központi forrása a `services/booking-options.js`; a frontend a katalógus API-ból kapja őket. A kész csomag ára a napi díj × éjszakák + egyszeri reptéri díj. Egyéni összeállításnál a négy tétel napi árának összege és annak 10%-os, egész forintra kerekített személyre szabási díja szorzódik az éjszakákkal. A ruha és ékszer továbbra is bérleti tétel, nem megvásárolt termék.

## Kosár és demó pénztár

A kosár a bejelentkezett fiókhoz tartozik, MySQL-ben tárolódik. Vendégként a Kosárba teszem gomb belépést kér, és az aktuális választást a belépés idejére `sessionStorage`-ban megőrzi. Belépés után automatikusan a kosárba kerül, ha még érvényes.

Legfeljebb 10 összeállítás menthető. Egy sor egy teljes élménycsomag, saját dátumokkal és vendégadatokkal. Több különböző időponthoz több sor adható hozzá. Módosításhoz távolítsd el a régi sort, majd a csomag vagy összeállító oldalán add hozzá az új választást. A kosárban tételenként látható a tartalom, időpont, vendégszám, érkezési mód és ár. Tétel törlése csak a saját kosárból lehetséges.

A szerver minden kosárbetöltéskor és a pénztár lezárásakor az aktuális kínálatból újraszámol. A kliens által beküldött ár nem írja felül az adatbázist. Lejárt dátum, inaktív összetevő vagy csökkentett férőhely esetén a tétel hibásként jelenik meg és a pénztár nem engedi lezárni. Ha az ár a megtekintés után változik, új összegellenőrzést kér.

A pénztár kapcsolattartói nevet, e-mailt és demó hozzájárulást kér. **Nincs bankkártyaszám, lejárat vagy CVC mező.** Kizárólag demó rendelés mentése történik. A mentés tranzakcióban írja a rendelési pillanatképet és üríti a kosarat. Egy kérésazonosító ismételt beküldése ugyanazt a rendelést adja vissza. A demó rendelések a Fiókom oldalon és a WPF adminprogramban megtekinthetők. Valódi fizetési vagy foglalási státuszt egyik sem jelent.

A hagyományos érdeklődés lehetősége is megmaradt, az új utazási és vendégopciókat az `opciok_json` mező őrzi.

## Adatbázis és képek

A kínálat 12 apartmant, 12 autót, 12 ruhatárat, 12 ékszerszettet és 12 kész csomagot tartalmaz, Essential, Signature és Privé kategóriákban. A meglévő kínálatot megtartottuk. A kínálati képek internetes URL-ek, helyi képfájl nem készül hozzájuk. Az adminprogram ikonja beágyazott arculati erőforrás. A külső képek betöltéséhez internet kell, az elérhetőségük a külső szolgáltatótól függ. A fotók illusztrációk.

A `kep` mező a borító URL-je, a `kepek_json` az extra képlinkeket tartalmazza. A JSON API a `kepek` tömböt adja a frontendnek és a WPF alkalmazásnak. Tételenként legfeljebb 20 különböző kép tárolható. Kizárólag teljes HTTP/HTTPS link fogadható el.

Új táblák:

| Tábla / mező | Szerep |
|---|---|
| kosar_tetelek | Felhasználóhoz kötött választások JSON formában; árat betöltéskor számolunk |
| demo_rendelesek | Demó rendelés kapcsolattartóval, összeggel, szerveroldali pillanatképpel és kérésazonosítóval |
| erdeklodesek.opciok_json | Vendégszám, opcionális nemek, távozás és reptéri választás |

## Fájlszerkezet

```text
MAISON/
  public/                    HTML, CSS, böngészős JavaScript
  server.js                  Express szerver, API, hitelesítés, jogosultság
  services/passwords.js      Bcrypt és régi fiókok belépéskori átállása
  services/booking-options.js Vendég- és utazási ellenőrzés, egyszeri díjak
  services/cart-routes.js    Kosár, demó pénztár és rendelés API
  database/maison.sql        Teljes phpMyAdmin import
  database/maison_3_migracio.sql  Adatmegőrző 2.2 → 3.0 frissítés
  desktop/MAISON.Admin/      C# WPF forrás
  downloads/                 Védetten letölthető Windows admincsomag
  scripts/                   Import, migráció, adminjog, jelszócsere, fordítás
  tests/                     Automatikus ellenőrzések
  .env                       Helyi adatbázis-beállítások
  package.json               Node függőségek és parancsok
```

## Új API-végpontok

Minden válasz `{ success: true, data: ... }` vagy `{ success: false, error: ... }` alakú. A belépés HttpOnly, SameSite=Strict cookie-t használ.

| Metódus és útvonal | Hozzáférés / szerep |
|---|---|
| GET /api/kosar | Saját kosár, belépve |
| POST /api/kosar | Új ellenőrzött összeállítás, belépve |
| DELETE /api/kosar/:id | Saját tétel törlése, belépve |
| POST /api/penztar/demo | Demó rendelés mentése, belépve |
| GET /api/rendelesek | Saját demó rendelések, belépve |
| GET /api/admin/letoltes | Windows WPF ZIP, admin |
| GET /api/kezelo/erdeklodesek | Legutóbbi 200 érdeklődés, admin |
| GET /api/kezelo/demo-rendelesek | Legutóbbi 200 demó rendelés, admin |

Megmaradtak a katalógus-, csomag-, árajánlat-, érdeklődés-, kedvenc-, regisztrációs és munkamenet-végpontok, valamint az öt kínálati táblát kezelő admin CRUD API. Az SQL-értékek paraméterezettek, a táblanevek engedélyezett listából származnak. A letöltés és az admin API jogosultságát a frontendtől függetlenül a szerver ellenőrzi.

## Ellenőrzések

```bat
npm test
npm run test:integration
npm run test:frontend
npm run test:gallery
npm run test:commerce
```

Az első parancs az önálló validációt és a jelszókezelést ellenőrzi. A többihez fusson egy importált, tesztelésre használható MySQL/MariaDB. A tesztek saját átmeneti fiókokat és rekordokat hoznak létre, ezeket a végén törlik. A DOM-tesztek a működést ellenőrzik, nem helyettesítik a vizuális és windowsos WPF próbát.

Ha nem indul: ellenőrizd a Node verziót, az `npm install` sikerét, a XAMPP MySQL állapotát, a `.env` beállításait és a 3.0 migráció importját. A `GET /api/status` megmutatja, kapcsolódik-e az adatbázis. A `503 Adatbázishiba` gyakori oka, hogy a régi adatbázisba még nem lett importálva az új migráció.
