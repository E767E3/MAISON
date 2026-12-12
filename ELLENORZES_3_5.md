# MAISON 3.5 ellenőrzés

Elkülönített MariaDB 10.11.19 tesztpéldány (127.0.0.1:3332), maison35_test nevű adatbázis. A saját XAMPP adatbázis nem része a próbának.

- 29 új HTTP/MySQL integrációs ellenőrzés sikeres: vendégenként eltérő ruha/méret/ékszer és szerveres ár; hibás méret/darabszám; mentés és tulajdonosvédelem; két felhasználó egyidejű, ütköző pénztárából pontosan egy rendelés; naptár és dátumos szabadcsomag-szűrés; lemondási jogosultság és felszabadulás; végpontok kizárják az idegen üzeneteket; profilmódosítás, új bcrypt-jelszó és más munkamenetek lezárása. A futtatható teszt: tests/experience-integration.js.
- 24 C# MySql.Data integrációs ellenőrzés sikeres: korábbi katalógusműveletek, új adminválasz és dátuma, üres válasz tiltása, rendelési állapotok mentése, lemondott rendelés újranyitásának tiltása, visszavont szerep és kijelentkezés.
- WPF win-x64 self-contained Release publish sikeres.
- 8 önálló JavaScript teszt, 34 frontend DOM-ellenőrzés és 35 kosár/pénztár/jogosultság regressziós ellenőrzés sikeres. A DOM-árteszt a vendégenkénti ruházatot is tartalmazó új árral számol.
- Chromium: 35 oldal/szélesség kombináció (7 oldal, 1440/1024/768/390/360 px), nincs JavaScript-kivétel vagy vízszintes túllógás. Vendégenkénti választók, naptár, mentés, visszatöltés, profil, két csomag összehasonlítása, termékoldal és mobilos ársáv ellenőrizve. Külön próba igazolta a mobilos dátumos szabadcsomag-szűrést is.
- A vizuális próbában az eredeti kép-URL-ek külön letöltött fotóbájtjai szolgálták ki a képkéréseket a böngésző hálózati korlátja miatt. A Google Maps külső kerete helyettesített; ez nem Google-renderelési teszt. A tesztképek nem kerültek a projektbe.
- A 3.5-ös automatikus SQL-export új adatbázisba kétszer importálható volt. A fiókok és a katalógus helyreálltak, az új személyes táblák üresek maradtak. A 3.4-ről az egyetlen SQL-fájllal történő frissítés megőrizte a régi kapcsolatüzenetet. Natív JSON-objektum/tömb exportja külön SQL-visszaolvasási próbán is átment.
- Pontosan egy .sql fájl van a kiadásban. Tesztfiókok, helyi .env/db.env és node_modules nem kerültek az archívumba.

A foglalás helyi demóműködés. Valódi fizetés, ruházati méretkészlet, automatikus foglaláslejárat vagy e-mail-küldés nincs. A korábbi jegyzőkönyvek történeti eredményeket tartalmaznak.
