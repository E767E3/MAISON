# MAISON 3.8

Magyar iskolai projekt: apartman, autó, ruházat és ékszer egy élménycsomagban. Frontend: HTML/CSS/JavaScript a public mappában. Backend: Node.js, Express, dotenv, mysql2, bcrypt. Admin: külön C# WPF program közvetlen MySql.Data adatkezeléssel.

A pénztár demó: pénzlevonást és valódi kapacitásfoglalást nem indít.

## Újdonságok a 3.8-ban

Vendégenként szigorúan női/férfi ruházat- és ékszerszűrés, nemváltáskor a nem megfelelő választás törlése, kosárszerkesztéssel és vendégmásolással együtt. A szerver is ellenőrzi a kollekciót. A WPF a frontend krém–mélyzöld–arany palettájával vált világos/sötét mód között, a választást helyben megjegyzi.

Frissítés: [FRISSITES_3_8.md](FRISSITES_3_8.md). 3.7-ről nincs új SQL-migráció; az új szervert, frontendet és a teljes WPF-csomagot is másold be. Saját `.env` és `db.env` megőrzendő. Új teszt: `npm run test:wardrobe`.

## Újdonságok a 3.7-ben

Négy lépéses összeállító, részletes és folyamatos ármagyarázat, ugyanazt a kosártételt frissítő szerkesztés, másolható és összecsukható vendégkártyák, felszereltség- és vendégszűrők eltávolítható címkékkel, szerveres szabadidőpont/tételalternatívák, nagyítható és mobilon lapozható galéria, mező melletti hibák és finomított megjelenés.

Frissítés: [FRISSITES_3_7.md](FRISSITES_3_7.md). Az új SQL-t importáld, a WPF-et is frissítsd; saját `.env` és `db.env` megőrzendő. Új teszt: `npm run test:comfort`.

## Újdonságok a 3.6-ban

Személyes élményajánló, képes csomagelőnézet, olvasottságot tároló értesítési harang, HU/EN webfelület és katalógusleírások, tulajdonosvédett PDF-demóösszesítő, WPF-áttekintő és adminműveleti napló. Finomított mobilfejléc, képanimációk és billentyűzetkezelés.

Frissítés: [FRISSITES_3_6.md](FRISSITES_3_6.md). Kell az új SQL-import és az `npm install` a PDFKit függőség miatt. A saját `.env` és `db.env` megőrzendő. Új teszt: `npm run test:salon`.

## Újdonságok a 3.5-ben

Foglaltsági naptár és dátumos csomagszűrés, tranzakcióval védett helyi demófoglalás, rendeléskövetés és WPF-állapotkezelés, vendégenkénti ruházat/méret/ékszer, mentett saját összeállítások, legfeljebb három csomag összehasonlítása, termékadatlapok, mobilos ársáv, név- és jelszómódosítás, WPF-es adminválaszok a fiókban.

Frissítéshez kövesd a [3.5-ös útmutatót](FRISSITES_3_5.md). Továbbra is egyetlen SQL-import van. A pénztár helyi foglaltságot rögzít; valós fizetés nem történik.

## Korábbi, 3.4-es funkciók

Automatikus SQL-pillanatkép katalógussal és visszaállítható fiókokkal, részletes Rólunk oldal, Kapcsolat űrlap és iskolai térkép. A kapcsolatüzenetek a friss WPF-ben olvashatók. Kövesd a [3.4-es frissítési útmutatót](FRISSITES_3_4.md); saját adatok megőrzéséhez frissítés előtt futtasd az új `npm run db:export` parancsot.

A futó szerver legfeljebb 5 másodpercenként frissíti a `database/maison.sql` fájlt. Valódi fiókokkal privát GitHub-tárolót használj; a fiókexport letiltható a `SQL_EXPORT_ACCOUNTS=false` beállítással.

## Frissítés és egyetlen SQL-import

A [3.3-as útmutató](FRISSITES_3_3.md) szerint kizárólag a `database/maison.sql` fájlt kell importálni. Ez tartalmaz minden táblát, korábbi frissítést, kezdőadatot és képlinket. Új telepítésre és meglévő MAISON 2.x/3.x adatbázisra is használható. Import előtt készíts mentést.

## Új telepítés

1. XAMPP: MySQL indítása; phpMyAdminhoz Apache is szükséges.
2. phpMyAdmin: `database/maison.sql` importálása. Adatbázis: `maison_projekt`.
3. `.env.example` másolása `.env` néven; saját DB_HOST, DB_PORT, DB_USER, DB_PASSWORD és DB_NAME beállítása.
4. CMD a projekt gyökerében: `npm install`, majd `npm start`.
5. Böngésző: `http://localhost:3000`. Ne fájlként nyisd meg az index.html-t.
6. Saját fiók regisztrálása; adminjoghoz: `npm run admin -- sajat@email.hu`.
7. Adminfiókkal a Fiókom oldalon letölthető az új Windows-adminprogram.

## WPF

A Windows-csomagot teljesen csomagold ki. A `db.env.example` fájlból készíts `db.env` fájlt az EXE mellett, és töltsd ki a helyi XAMPP adatait. A MAISON adminfiókoddal lépj be. A MySQL-felhasználó és a MAISON-fiók különböző adat.

Forrás: `desktop/MAISON.Admin/MAISON.Admin.csproj`. NuGet: `MySql.Data` és `BCrypt.Net-Next`. Az adatbáziskód a DatabaseClient.cs, DatabaseSettings.cs és CatalogValidation.cs fájlokban van. A képek külső URL-ekről, aszinkron, memóriacache használatával jelennek meg.

Fordítás: `dotnet build desktop/MAISON.Admin/MAISON.Admin.csproj -c Release`.
Letölthető Windows-kiadás újraépítése: `npm run admin:build` (.NET 10 SDK).

## Új frontendfunkciók

Vendégenként férfi/nő választás, ruhák és ékszerek férfi/női/uniszex szűrése és keresése, betöltési kártyák, értesítések és kosároldalpanel. Friss adatbázisban 24 ruházati és 24 ékszeres összeállítás szerepel 4–4 fotóval. A galériák valós fotókból válogatott stílusinspirációk, egyes fotók több összeállításban is szerepelnek. A képek linkként az SQL-ben vannak, nem helyi katalógusképfájlok.

## Tesztek

`npm test`, `npm run test:integration`, `npm run test:frontend`, `npm run test:gallery`, `npm run test:commerce`.
C# képcache-tesztek: `dotnet run --project desktop/MAISON.Admin.Tests -c Release`.
A közvetlen MySql.Data integráció külön tesztprojektjének használatát a frissítési útmutató írja le.

A `.env`, `db.env`, node_modules, bin, obj és publish könyvtárak helyi állományok. A WPF-programhoz tartozó helyi MAISON ikon kivételével a katalógusfotókat külső URL-ről kérik le a kliensek.

## A 3.3-as kiadás ellenőrzése

Lásd [ELLENORZES_3_3.md](ELLENORZES_3_3.md). A korábbi ELLENORZES.md a 3.2-es WPF- és adatbázispróbák történeti jegyzőkönyve.
