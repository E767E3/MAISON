> A 3.3-as csomagban egyetlen SQL-import van: `database/maison.sql`. Lásd FRISSITES_3_3.md.

# MAISON 3.2 – MySql.Data és bővített kollekciók

## Meglévő projekt frissítése

1. Készíts adatbázismentést. Állítsd le a Node szervert és a régi adminprogramot.
2. Másold be az új forrásfájlokat; a saját `.env` fájlodat tartsd meg.
3. A phpMyAdminban importáld a `database/maison.sql` fájlt a már 3.0/3.1-es adatbázisba. A teljes `maison.sql` friss telepítéshez készült.
4. CMD a projekt gyökerében: `npm install`, majd `npm start`.
5. Böngészőben Ctrl+F5, hogy az új JavaScript és CSS töltődjön be.
6. A régi WPF helyett az új Windows-csomag teljes tartalmát csomagold ki egy új mappába.

A migráció új `nem` oszlopot ad a ruhákhoz és ékszerekhez, valamint 12–12 új mintatételt. Az eredeti mintatételeket azonosító és név együtt azonosítja. Csak az üres/egyképes mintagalériákat bővíti; a már saját, többképes galériákat megőrzi. Az új azonosítókkal ütköző saját rekordot az INSERT IGNORE nem írja felül. Emiatt személyre szabott adatbázisban a darabszám eltérhet a friss telepítés 24–24 tételétől. A migráció többször is futtatható.

## WPF: közvetlen MySQL kapcsolat

A `desktop/MAISON.Admin/MAISON.Admin.csproj` Visual Studióban megnyitható. NuGet-csomagok:

- `MySql.Data` 9.5.0 – Oracle Connector/NET, `MySql.Data.MySqlClient` névtér.
- `BCrypt.Net-Next` 4.0.3 – a Node bcrypt jelszavainak ellenőrzése C#-ban.

A `DatabaseClient.cs` kezeli a közvetlen adatbázisműveleteket. `MySqlConnection`, `MySqlCommand`, paraméterek és aszinkron adatolvasás szerepel benne. A `CatalogValidation.cs` a szerkesztési szabályokat tartalmazza. A webes frontend továbbra is a Node szerverrel kommunikál, és a Node továbbra is dotenv + mysql2 csomagokat használ.

Másold a program mellett lévő `db.env.example` fájlt `db.env` néven. Állítsd be benne a saját XAMPP MySQL adatokat. Ez külön helyi konfiguráció, nem a MAISON-fiók jelszava. A letöltési csomagban csak példa van.

```dotenv
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=maison_projekt
```

A WPF belépőképernyőjén kiválasztható/beírható a db.env teljes elérési útja. A program helyi localhost/loopback adatbázishoz készült. A XAMPP MySQL-nek futnia kell; a WPF közvetlen adatkezeléséhez a Node nem szükséges. A weboldalhoz és az adminprogram webes letöltéséhez viszont el kell indítani a Node szervert.

Az oldalon regisztrált, `npm run admin -- sajat@email.hu` paranccsal előléptetett fiókkal lépj be. A MySQL root jelszó és a MAISON-fiók jelszava külön adat. Ha a fiók még régi scrypt jelszót tárol, lépj be egyszer a weboldalon az automatikus bcrypt-átálláshoz, vagy futtasd az `npm run password -- sajat@email.hu` parancsot.

A belépés nyolcórás adatbázisos munkamenetet hoz létre. Minden adatbázisművelet ellenőrzi a munkamenetet és az aktuális adminszerepet, módosításnál tranzakcióval. A leállított/lejárt vagy visszavont jogosultság nem ad hozzáférést. A programba nem égetünk adatbázisjelszót. A helyi db.env fájlt ne töltsd fel GitHubra; a .gitignore kizárja.

Fordítás: `dotnet build desktop/MAISON.Admin/MAISON.Admin.csproj -c Release`.
Windows-kiadás: `npm run admin:build`. A létrejövő teljes ZIP-et kell terjeszteni, nem csak az EXE-t. A programban megmaradtak az aszinkron képek, a memóriacache, a többképes galéria és a MAISON ikon.

## Frontend és képek

- Vendégenként külön férfi/nő mező. Az új webes választásnál kötelező, az árat nem változtatja meg. A szerver a régi kosarak opcionális adatait továbbra is érti.
- Férfi, női és uniszex címkék a ruhákon és ékszereken, külön szűrővel és névkeresővel. A szűrés nem cseréli le automatikusan a választott tételt; az összesítőben mindig látszik, mi maradt kiválasztva.
- A csatolt tanórai minta működési megoldásai: betöltési kártyák, rövid késleltetésű keresés, legfeljebb három bezárható értesítés, kosár-oldalpanel. A MAISON natív JavaScriptet és dialogot használ; Bootstrap-függőség nem került bele.
- Friss adatbázisban 24 ruházati és 24 ékszeres tétel; mindegyikhez 4 különböző képlink. Ezek 48 külön fotóforrásból válogatott stílusinspirációk. Egyes fotók több összeállításban is szerepelnek. Nem ugyanazon konkrét termék négy nézetét állítjuk róluk.
- A kép URL-je a `kep`, a többi link a `kepek_json` SQL-mezőbe kerül. Az API `kepek` JSON-tömböt ad vissza, ezt használja a frontend és ezt olvassa a WPF is.
- A WPF-ben a kollekció és a galérialinkek is szerkeszthetők. A képek külső fotószolgáltatóról töltődnek; internet szükséges hozzájuk.
- A projektben kizárólag a MAISON alkalmazásikon helyi kép. A katalógusfotókhoz nem kerül képfájl a mappába.

## Ellenőrzések

`npm test`, `npm run test:integration`, `npm run test:frontend`, `npm run test:gallery`, `npm run test:commerce`.

Képcache és C# logika: `dotnet run --project desktop/MAISON.Admin.Tests -c Release`.

Közvetlen MySql.Data integráció külön tesztadatbázison:
`dotnet run --project desktop/MAISON.Database.Tests -c Release -- <teszt-db.env> <teszt-admin-email> <teszt-admin-jelszó>`.
Ez a teszt saját rekordot készít és töröl, a megadott teszt-admin szerepét átmenetileg megváltoztatja, majd visszaállítja; saját éles adatbázis helyett kizárólag tesztpéldányon használd.

A korábbi 189 oldalas dokumentáció a 3.1-es állapotot írja le. Az új közvetlen MySql.Data felépítéshez ez a frissítési útmutató és a 3.2-es C# forrás az irányadó.
