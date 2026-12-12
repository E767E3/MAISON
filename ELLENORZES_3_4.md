# MAISON 3.4 – ellenőrzés

Elkülönített MariaDB 10.11.19 példány, localhost:3332. A felhasználó saját XAMPP-adatbázisához nem nyúltunk.

- 17 új API/export ellenőrzés sikeres: üzenetvalidálás, tényleges tárolás, adminlista, vendégtiltás, idézőjel/ékezet megőrzése, bcrypt-fiók export és import, visszaállított fiók jelszóellenőrzése, kapcsolati adatok/munkamenetek/rendelések kihagyása, olvasható URL-ek, változatlan export nem írja a fájlt, fiókexport kikapcsolása, közvetlen adatbázis-változás automatikus észlelése.
- Külön valós HTTP-regisztráció a 3034-es tesztszerveren: a fiók azonnal bekerült az automatikusan írt SQL-be, kizárólag jelszóhashsel. A teszt ideiglenes exportját a kiadás előtt tiszta kezdőadatokra állítottuk vissza.
- Közvetlen MySql.Data integráció: 18 sikeres ellenőrzés, ebből 3 új az üzenetlistát, a teljes tárgy/üzenet visszaolvasását és a törlés tiltását ellenőrzi.
- WPF win-x64 self-contained Release publish sikeres. A NuGet sérülékenységi lista hálózati ellenőrzése ebben a környezetben nem volt elérhető (NU1900), a fordítás elkészült.
- Frontend DOM: 34 sikeres ellenőrzés. Kosár/pénztár/jogosultság regresszió: 35 sikeres ellenőrzés.
- Chromium: 20 oldal/szélesség kombináció (főoldal, Kapcsolat, Rólunk, összeállító; 1440/1024/768/390/360 px), nincs JavaScript-kivétel vagy vízszintes túllógás. A Kapcsolat űrlap valódi API-val és adatbázissal sikeres; sikeres küldés után az űrlap kiürült.
- A térkép iframe-címe és az Üllői út 303. cím szerepel a nézetben. A külső Google-keretet a vizuális teszt hálózati korlátja miatt helyettesítettük; a beágyazás tényleges Google-renderelését ez a próba nem bizonyítja. Az iskola címét a hivatalos elérhetőségi oldalon ellenőriztük.
- A kiadásban pontosan egy .sql fájl található, tesztfiókok és helyi .env/db.env nélkül. A képek továbbra is külső URL-ek.

A korábbi 3.3/3.2 jegyzőkönyvek történeti eredményeket tartalmaznak. A pénztár továbbra is demó.
