# MAISON 3.2

Magyar iskolai projekt: apartman, autó, ruházat és ékszer egy élménycsomagban. Frontend: HTML/CSS/JavaScript a public mappában. Backend: Node.js, Express, dotenv, mysql2, bcrypt. Admin: külön C# WPF program közvetlen MySql.Data adatkezeléssel.

A pénztár demó: pénzlevonást és valódi kapacitásfoglalást nem indít.

## Frissítés 3.1-ről

Olvasd el a [3.2-es frissítési útmutatót](FRISSITES_3_2.md). A phpMyAdminba a `database/maison_3_2_migracio.sql` fájlt importáld; őrizd meg a saját `.env` fájlodat.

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
