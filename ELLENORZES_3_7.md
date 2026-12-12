# MAISON 3.7 ellenőrzés

Elkülönített MariaDB 10.11.19 tesztpéldány (127.0.0.1:3332, maison37_test); a felhasználó saját XAMPP adatbázisa nem része a próbának.

- 24 új HTTP/MySQL ellenőrzés sikeres: teljes kosárválasztás visszatöltése, tulajdonosvédelem, ugyanaz a rekord frissül, nincs duplikáció, szerverár, hibás és foglalt módosítás visszagörgetése, felszereltség/vendégszűrés, szabad alternatívák és időpontok, nyilvános válasz személyesadat-mentessége, adminmezők és hibás érték tiltása. Forrás: tests/comfort-integration.js.
- 8 önálló JavaScript teszt, 34 frontend DOM-ellenőrzés, 29 élmény/foglalás/profil, 35 kosár/pénztár/jogosultság és 21 ajánló/értesítés/PDF/napló regressziós ellenőrzés sikeres.
- 32 C# MySql.Data integrációs ellenőrzés sikeres, köztük felszereltség beszúrása, módosítása és hibás érték tiltása. WPF self-contained win-x64 Release publish sikeres. A NuGet sérülékenységi adatlekérése a környezetben nem futott végig; ez nem biztonsági audit.
- Chromium: 8 oldal × 5 szélesség (1440/1024/768/390/360 px), 40 oldal/szélesség kombináció angol nyelven, nincs JavaScript-kivétel vagy vízszintes túllógás. Vendégkártyák kisebb nézetekben is ellenőrizve. További próbák: lépésenkénti validálás, első hibás mező, másolás és méretmegőrzés, visszalépés, kliensár és szerverár egyezése, HU/EN közben megmaradó mezők, valódi kosártétel módosítása, galéria és billentyűzet, alternatív időpont/tételcsere és személyesadat-megőrzés, szűrőcímke törlése, csökkentett mozgás.
- Mobilos és asztali képernyőképek vizuálisan is ellenőrizve: krémszínű lépéses felület, negyedik lépés és tételes árösszesítő. A tesztképek nem részei a kiadásnak.
- A képkéréseket az eredeti külső URL-ekhez külön letöltött fotóbájtok szolgálták ki a tesztben. A Google Maps kerete helyettesített; ez nem a külső szolgáltatók működési tesztje. A projektben nincs helyi katalógusképmappa.
- Az exportált 3.7-es SQL új adatbázisba kétszer importálható volt. A katalógus, angol leírások, felszereltség és fiókok visszaálltak; személyes foglalási/mentési rekordok nem kerültek a projektpillanatképbe. A 3.6-ról az egyetlen SQL-lel végzett frissítés megőrizte a régi kapcsolatüzenetet.
- Csomagoláskor ZIP-integritás, pontosan egy .sql, tesztfiókok hiánya, helyi .env/db.env és node_modules kizárása, a public mappa katalóguskép-fájlmentessége ellenőrizve.

A böngészős ellenőrzés nem teljes akadálymentességi audit. A WPF felülete fordítással, adatkezelése futó MySQL-tesztekkel ellenőrzött; külön interaktív asztali megjelenítési teszt nem történt ebben a körben. A korábbi jegyzőkönyvek történeti eredményeket tartalmaznak.
