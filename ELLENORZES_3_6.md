# MAISON 3.6 ellenőrzés

Elkülönített MariaDB 10.11.19 példányon (127.0.0.1:3332, maison36_test), a felhasználó saját XAMPP adatbázisának módosítása nélkül.

- 21 új HTTP/MySQL ellenőrzés sikeres: személyes értesítések, tulajdonosvédelem, olvasottság, állapotváltás és adminválasz, HU/EN PDF, idegen PDF tiltása, ajánló kerete/férőhelye, hibás paraméter, webes adminnapló és angol leírás. Futtatható forrás: tests/salon-integration.js.
- 8 önálló JavaScript teszt, 34 frontend DOM-ellenőrzés, 29 élmény/foglalás/profil és 35 kosár/pénztár/jogosultság regressziós ellenőrzés sikeres. A DOM-teszt teljes oldalbetöltést vár, a DOM-megfigyelők bezárt ablakon nem dolgoznak tovább.
- 29 C# MySql.Data integrációs ellenőrzés sikeres: katalógus, adminválasz, állapotváltás, jogosultság, áttekintő, napló, naplómódosítás tiltása és angol mező mentése. WPF self-contained win-x64 Release publish sikeres.
- Chromium: 8 oldal × 5 szélesség (1440/1024/768/390/360 px), összesen 40 oldal/szélesség kombináció angol nyelven, nincs JavaScript-kivétel vagy vízszintes túllógás. Nyelvváltás megőrzi a vendégadatokat; képes előnézet négy képpel, változatlan árral; vendég/belépett értesítési felület, mobilmenü Escape, csökkentett mozgás ellenőrizve. Ez nem teljes WCAG-audit.
- A vizuális próbában az eredeti kép-URL-ek külön letöltött fotóbájtjai szolgálták ki a képkéréseket a böngésző hálózati korlátja miatt. A Google Maps kerete helyettesített; ez nem külső térképszolgáltatás tesztje. A tesztfotók nem részei a kiadásnak.
- HU és EN PDF egy-egy oldal: beágyazott betűk, ő/ű karakterek, szövegkinyerés és lábléc ellenőrizve. Nyolc csomag, csomagonként hat vendég: ötoldalas PDF, üres oldal nélkül, minden oldalon helyes oldalszámmal. A dokumentum utolsó oldala vizuálisan is ellenőrizve.
- A 3.6-os SQL-pillanatkép új adatbázisba kétszer importálható volt; fiókok és a 24 ruházat angol leírása helyreálltak. A személyes foglalási/mentési táblák üresek maradtak. A 3.5-ös kiadásról az egyetlen SQL-lel végzett frissítés megőrizte a régi kapcsolatüzenetet.
- A ZIP-ek sértetlensége, az egyetlen .sql, a helyi .env/db.env és node_modules kizárása, a tesztfiókok hiánya és a public mappa katalóguskép-fájlmentessége csomagoláskor ellenőrizve.

A PDF és a pénztár demó. A WPF vizuális felülete fordítással, adatkezelése futó MySQL-tesztekkel ellenőrzött; külön interaktív asztali megjelenítési teszt nem történt ebben a körben. A korábbi jegyzőkönyvek történeti eredményeket tartalmaznak.
