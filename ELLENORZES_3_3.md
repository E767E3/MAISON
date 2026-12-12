# MAISON 3.3 ellenőrzés – 2026. december 12.

A próba elkülönített MariaDB 10.11.19 példányon futott, 127.0.0.1:3332 címen. A saját XAMPP adatbázishoz nem nyúltunk.

- Egyetlen SQL: új adatbázis importja, ismételt import, hiányzó oszlopokat tartalmazó régi séma frissítése és meglévő 3.2 adatbázis importja sikeres.
- 12 ingatlan, 12 autó, 24 ruházati tétel, 24 ékszeres tétel, 12 csomag. Új telepítéskor a ruhák és ékszerek 4–4 fotólinket kapnak.
- Ismételt importkor a teszt saját felhasználója, egyedi neve, egyképes és többképes galériája, valamint demó rendelésének összege megmaradt. Nem keletkeztek duplikált mintatételek.
- Önálló JavaScript tesztek: 8 sikeres.
- Valódi HTTP/MySQL integráció: 124 sikeres ellenőrzés.
- Kosár, demó pénztár és jogosultságkezelés: 35 sikeres ellenőrzés.
- Galériák: 36 sikeres API/MySQL/DOM ellenőrzés.
- Frontend DOM: 34 sikeres ellenőrzés.
- Chromium: 11 oldal öt szélességen (1440, 1024, 768, 390, 360 px), összesen 55 kombináció; nincs vízszintes túllógás vagy JavaScript-kivétel. Világos és sötét mód, témamegőrzés, mobilmenü, ruhaszűrés, férfi/nő vendégválasztás és csökkentett mozgás ellenőrizve.
- Asztali és mobilfelület képernyőképei szemrevételezve. A böngésző hálózati korlátja miatt a vizuális próbában ugyanazoknak az eredeti kép-URL-eknek külön letöltött fotóbájtjai szolgálták ki a képkéréseket. A tesztképek nem részei a projektnek.

A WPF forrása és futtatható programja az előző, MySql.Data alapú kiadásból maradt; az SQL-importútmutató frissült. A pénztár továbbra is demó, nem von le pénzt és nem foglal valódi kapacitást.
