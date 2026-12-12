# MAISON 3.6 – személyes élmények és admináttekintő

## Frissítés 3.5-ről

1. Állítsd le a Node szervert és a WPF-et. Készíts teljes phpMyAdmin-exportot a jelenlegi adatbázisról; a korábbi projektmappát is őrizd meg.
2. Másold be az új projektet. Saját `.env` és WPF `db.env` fájlodat tartsd meg; ezek szándékosan nincsenek a csomagban. A minták `.env.example` és `db.env.example` néven elérhetők.
3. Futtasd a projekt gyökerében: `npm install`. Új függőség a PDFKit; a verzió a package-lock.json fájlban is rögzített.
4. Importáld az új kiadás egyetlen `database/maison.sql` fájlját ugyanabba a MAISON-adatbázisba. A fájl alapértelmezett neve `maison_projekt`; eltérő adatbázisnévnél a CREATE DATABASE és USE sorokat is igazítsd hozzá. Az SQL hozzáadja az új oszlopokat és táblákat, nem törli a meglévő fiókokat, rendeléseket és üzeneteket. A hiányzó mintatételeket feltölti. A saját, módosított leírásokat nem fordítja felül.
5. Indítsd el: `npm start`; a böngészőben Ctrl+F5. A teljes új Windows-csomagot csomagold ki, a régi program mellől a saját `db.env` fájlodat másold át.
6. Sikeres ellenőrzés után `npm run db:export` paranccsal frissítheted a GitHubra szánt SQL-pillanatképet az aktuális katalógussal és a beállítás szerint a fiókokkal. Ne a régi csomag SQL-fájljával írd felül az új pillanatképet.

Új telepítésnél ugyanez az egy SQL-import kell, majd a mintából létrehozott `.env`, `npm install` és `npm start`. XAMPP-ban a MySQL szükséges, phpMyAdminhoz az Apache is. A statikus fájlok a `public` mappában maradtak. A katalógusfotók kizárólag SQL-ben tárolt külső URL-ek; internetkapcsolat kell a megjelenítésükhöz.

## Élményajánló

A navigáció Élményajánló pontja az `ajanlo.html` oldalra vezet. Alkalom, hangulat, vendégszám és napi alapkeret alapján legfeljebb három aktív csomagot mutat, rövid indoklással. A férőhely és az alapár szigorú feltétel; keret feletti csomagot nem ajánl. Az alkalom és a hangulat szabályokkal rangsorol, nem gépi tanulásos szolgáltatás.

A keret az alapcsomag napi díjára vonatkozik. A vendégenkénti ruházat, a személyre szabás, az éjszakák és az egyszeri reptéri szolgáltatás módosíthatja a végösszeget. Az ajánló önmagában nem dátumos foglaltságkereső; a meglévő naptár és a szerveres pénztárellenőrzés továbbra is érvényes.

## Az élményem képekben

A csomag és a Saját élmény oldalon új előnézeti gomb nyitja meg a kiválasztott apartman, autó, ruházat és ékszer képes összeállítását. A nagy képeknél az első vendég ruházata és ékszere szerepel, alatta minden vendég választása külön sorban látható. A dátum és az aktuális ár is megjelenik. Az előnézet nem módosítja a csomag alapját vagy az árat, nem indít foglalást. Bezárás után folytatható az összeállítás.

## Értesítések

A fejléc harangja a saját rendelési állapotokról és a saját, bejelentkezve elküldött kapcsolatüzenetek adminválaszairól értesít. A jelvény az olvasatlan események számát mutatja. Egy esemény megnyitása vagy a Mindet olvasottnak jelölöm gomb adatbázisba menti az olvasottságot. Másik fiók eseménye nem kérhető le és nem jelölhető meg.

Látható böngészőlapon 15 másodpercenként frissül. A legutóbbi 50 eseményt mutatja, rendelésenként az aktuális állapotból képez eseményt; ez nem teljes állapottörténet. Ismét azonos állapotra visszatérő rendelés azonos eseménykulcsot kap. Új adminválasz szövege új eseményt jelent. Vendégként belépési felhívás, hálózati hibánál újrapróbálható állapot látható. E-mail és pushértesítés nincs.

## Magyar és angol felület

A fejléc HU/EN gombjai azonnal váltanak, az űrlapok addigi választásai megmaradnak. A választott nyelvet a böngésző helyben megjegyzi. A szótár a `public/locales/en.json`, a működés a `public/i18n.js` fájlban található. Dátum- és pénzformázás, mezőfeliratok és a képernyőolvasók egyes feliratai is követik a nyelvet.

A kezdőkatalógus csomagjai és termékei angol leírást is kaptak. A saját termékekhez a WPF-ben külön, nem kötelező Angol leírás mező tölthető ki; adatbázisban `leiras_en`. Üres angol mezőnél a magyar leírás marad. Az ügyfelek neveit, saját mentésneveit és személyes üzeneteit nem fordítjuk. A csomag- és márkanevek változatlanok. Ez a nyelvváltás a weboldalra vonatkozik; a WPF kezelőfelülete magyar.

## PDF rendelési összesítő

A Fiókom rendeléskártyáin PDF letöltés érhető el. A szerver kizárólag a bejelentkezett tulajdonosnak adja ki a dokumentumot. A letöltés a választott HU/EN nyelvet követi. A PDF tartalmazza a rendelésazonosítót, ügyféladatokat, aktuális állapotot, csomagokat, dátumokat, vendégenkénti ruházatot/méretet/ékszert, napi alapárat, felárat, egyszeri reptéri díjat és az összeget.

A dokumentum a mentett rendelési pillanatképből készül, a későbbi katalógusár nem írja át. A helyi demóműködést külön jelzi: nem számla, nem valódi szolgáltatási szerződés, pénzlevonás nincs. Hosszabb listát több oldalra tördel és oldalszámoz. A Lato betűkészlet beágyazott, így az ő/ű betűk megmaradnak; a betűk és az OFL licenc az `assets/fonts` mappában vannak. Ezek nem katalógusképek.

## WPF áttekintő

Belépés után az Áttekintő nyílik meg. Négy kártya mutatja a beérkezett rendeléseket, megválaszolatlan üzeneteket, aktív/jövőbeli foglalási tételeket és a nem lemondott rendelések demóösszegét. A foglalási szám tételszám, nem vendégszám. A demóösszeg nem valódi bevétel.

Megjelenik az öt legnépszerűbb csomagnév a legutóbbi 2000 nem lemondott rendelés tételeiből, és az öt legutóbbi adminművelet. A Frissítés gomb újra lekérdezi az adatokat. Üres adatbázisnál üres állapot látható. A WPF továbbra is közvetlenül a MySql.Data NuGet-csomaggal kezeli a helyi adatbázist, a Node szerver nélkül is használható.

## Adminműveletek naplója

Az Adminnapló menü csak olvasható listán mutatja a legutóbbi 200 műveletet, kereséssel. A WPF katalóguslétrehozást, szerkesztést, törlést, rendelési állapotváltást és adminválaszt naplóz: ki, mikor, milyen táblán, melyik rekorddal, mely mezőkkel dolgozott. A webes admin API katalógusműveletei is naplózottak; nyilvános webes adminoldal továbbra sincs.

A WPF a változást és a naplóbejegyzést közös tranzakcióban menti. A webes katalógus API-nál a naplóhiba a szerver konzolján jelenik meg; a már sikeres katalógusmódosítást nem vonja vissza. Jelszó, jelszóhash vagy az üzenetek teljes tartalma nem kerül a napló részleteibe. A phpMyAdminban kézzel kiadott SQL, import és parancssori műveletek nem részei ennek az alkalmazásszintű naplónak. Ez nem manipulálás ellen védett adatbázis-audit.

## Megjelenés és kezelhetőség

Új képes ajánlóoldal, krémszínű előnézeti párbeszéd, képek finom belépése, hibás képek kezelése, új üres/hibaállapotok és hangsúlyos billentyűzetfókusz kerültek a felületre. A mobilmenü Escape-pel zárható, visszaadja a fókuszt a menügombnak. A natív párbeszédek is kezelhetők billentyűzettel. Csökkentett mozgást kérő rendszerbeállításnál a mozgások visszafogottak. A több navigációs pont miatt a mobilmenü korábban kapcsol be, 360 px-en is elfér a fejléc.

## SQL és mentés

Új táblák: `ertesites_olvasas`, `admin_naplo`. Új mező: `demo_rendelesek.allapot_datum`; az öt katalógustábla `leiras_en` mezője. A frissítés az egyetlen SQL-ben feltételesen adja hozzá ezeket, újraimportálható.

Az automatikus projektpillanatkép a katalógust és opcionálisan a visszaállítható fiókokat menti. A személyes üzenetek, kosarak, mentések, rendelések, foglalások, olvasottságok és naplóadatok tartalma nem kerül a GitHubra szánt SQL-be. Teljes gépköltöztetéshez phpMyAdmin-export szükséges. A fiókok jelszava bcrypt-hashként szerepel, nem olvasható jelszóként; fiókexport a `SQL_EXPORT_ACCOUNTS=false`, automatikus export a `SQL_AUTO_EXPORT=false` beállítással kapcsolható ki.

## Források és ellenőrzés

- Frontend: `public/ajanlo.html`, `salon.js`, `salon.css`, `i18n.js`, `locales/en.json`, valamint az alkalmazás meglévő scriptjei.
- Backend: `services/salon-routes.js` (ajánló, értesítés, PDF), `services/audit.js`, `server.js`.
- WPF: `desktop/MAISON.Admin/DatabaseStudio.cs`, `StudioDashboard.cs`, `DatabaseClient.cs`, `MainWindow.xaml` és kapcsolódó részleges osztályok.
- SQL: `database/maison.sql`; export szerkezete `services/sql-schema.js`.
- Új HTTP/MySQL teszt: `npm run test:salon`. Kizárólag elkülönített, `test` végű adatbázisnévvel futtasd, a többi integrációs tesztet is tesztadatbázison használd.
- A kiadás konkrét ellenőrzései: `ELLENORZES_3_6.md`.
