# MAISON 3.2 ellenőrzés – 2026. december 9.

A futtatás külön, a munkamappában létrehozott MariaDB 10.11 tesztpéldányon történt (127.0.0.1:3332). A felhasználó meglévő XAMPP adatbázisához nem nyúltunk.

- Teljes maison.sql import és a 3.2-es migráció ismételt futtatása: sikeres. 12 apartman, 12 autó, 24 ruházati és 24 ékszeres tétel, 12 csomag. A ruhák és ékszerek mindegyikéhez 4 képlink tartozik.
- 48 külön fotóforrás HTTP-válaszának ellenőrzése és képfájl-dekódolása: mind sikeres. A képek szemrevételezve, egy hibás link működő fotóra cserélve. Az ellenőrzési képfájlok nem kerültek a projektbe.
- npm test: 8 sikeres önálló JavaScript teszt.
- npm run test:integration: sikeres HTTP- és MySQL-integráció, a bővített 72 tételes kínálattal és eltérő borítókép-URL-ekkel.
- npm run test:commerce: 35 sikeres ellenőrzés, kosár, demó pénztár, bcrypt, adminletöltés és jogosultság-visszavonás.
- npm run test:gallery: 36 sikeres API-, MySQL- és DOM-ellenőrzés.
- npm run test:frontend: 34 sikeres DOM-ellenőrzés; többek között kötelező férfi/nő mezők, női kollekciószűrő, névkereső és értesítéssor.
- C# képcache és HTTP-képletöltő logika: 20 sikeres ellenőrzés.
- MySql.Data integráció: 15 sikeres ellenőrzés. Node bcrypt hash ellenőrzése C#-ban, paraméterezett INSERT/UPDATE/DELETE, magyar ékezetek, galériák, kapcsolt csomagok, hibás mezők, idegen kulcs, visszavont szerep és kijelentkezés.
- WPF Release build és önálló win-x64 publish: sikeres, 0 hiba.
- Natív Windows WPF UI Automation: a program elindult, a belépés sikeres, a 12 apartman ténylegesen betöltődött MySql.Data kapcsolattal.
- Chromium asztali és 390 px-es mobilnézet: szűrők, vendégválasztás, bejelentkezett kosároldalpanel és Escape működött, nem volt vízszintes túllógás vagy JavaScript-kivétel. A külső fotók eredeti URL-jeit külön ellenőriztük; a sandbox böngésző hálózati korlátja miatt a vizuális próbában ugyanazon fotók előzetesen letöltött bájtjait szolgálta ki a teszt.

A tesztek a helyi iskolai funkciókat ellenőrzik. Valós fizetés, kapacitásfoglalás vagy teljes élesüzemi terhelésvizsgálat nem része a projektnek.
