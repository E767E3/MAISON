# MAISON 3.8 ellenőrzés

Elkülönített MariaDB 10.11.19 példány (127.0.0.1:3332, maison38_test), a felhasználó saját XAMPP adatbázisának módosítása nélkül.

- 11 új HTTP/MySQL kollekcióellenőrzés sikeres: vegyes társaság megfelelő választása; női/férfi téves ruha és ékszer elutasítása; szigorú szűrés uniszexre is; kosárba helyezés; nemváltás és ruházatcsere együtt; hibás módosítás megőrzi a korábbi rekordot; mentett összeállítás. Forrás: tests/wardrobe-integration.js.
- Chromium: 17 sikeres ellenőrzés, köztük nem előtt letiltott mezők, női/férfi opciók, első vendéget követő képes kollekció, másik vendég független választása, nemváltáskor törlés és méretmegőrzés, másolás, szerveres ajánlat, HU/EN közben megmaradó adat és kosár-visszatöltés. Szűrt vendégkártyák 1440/1024/768/390/360 px-en nem lógnak túl; nincs JavaScript-kivétel.
- 8 önálló JavaScript teszt, 34 frontend DOM-ellenőrzés, 29 élmény/foglalás/profil, 24 kosárszerkesztés/szűrés/alternatíva, 35 kosár/pénztár/jogosultság és 21 ajánló/értesítés/PDF/napló regressziós ellenőrzés sikeres. A ruházati fixture-ök az új kollekciószabály szerinti érvényes párosítást használnak.
- 10 WPF-témaellenőrzés sikeres: hibás helyi beállítás kezelése, webes palettával egyező színek, meglévő brush és beviteli mező frissülése, beírt adat megőrzése, kapcsolófelirat, visszaváltás, beállítás visszatöltése, meglévő dashboardkártya tényleges háttérszíne és a galéria témakövetése.
- A WPF-témateszt négy nézetet renderelt adatbázis nélkül: világos/sötét bejelentkezés és világos/sötét dashboard. A világos dashboard és sötét bejelentkezés vizuálisan is ellenőrizve. A tesztképek nem részei a kiadásnak.
- 32 C# MySql.Data adatkezelési regressziós ellenőrzés sikeres. Self-contained win-x64 Release publish sikeres. A témabeállítás külön helyi JSON, nem adatbázisadat.
- A képkéréseket az eredeti URL-ek külön letöltött fotóbájtjai szolgálták ki a böngészős tesztben. Ez nem a külső képoldalak rendelkezésre állásának tesztje; a tesztfotók nem kerültek a projektbe.
- A 3.8 nem módosít SQL-szerkezetet. Az egyetlen importfájl és korábbi migrációk megmaradtak. Csomagoláskor ZIP-integritás, egyetlen .sql, tesztfiókok hiánya, node_modules/bin/obj/publish és saját .env/db.env kizárása, a public mappa katalóguskép-fájlmentessége ellenőrizve.

A renderelt WPF-nézetek a felület tartalmát vizsgálják, nem az operációs rendszer saját ablakkeretét. Ez nem teljes akadálymentességi vagy biztonsági audit. A korábbi jegyzőkönyvek történeti eredményeket tartalmaznak.
