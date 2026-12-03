# MAISON 3.0 – ellenőrzési jegyzőkönyv

Dátum: 2026. december 3.

| Ellenőrzés | Eredmény |
|---|---|
| Önálló dátum-, opció- és bcrypt tesztek | 8 sikeres |
| Katalógus, fiók, érdeklődés, kedvenc, CRUD és privát fájlok HTTP/MySQL tesztje | 100 sikeres |
| Frontend DOM-működés | 27 sikeres |
| Többképes galéria, tárolás, API és lapozás | 36 sikeres |
| Kosár, demó pénztár, bcrypt átállás és adminletöltési jogosultság | 35 sikeres |
| Korábbi 2.2 SQL → 3.0 migráció | Kétszeri import és adatmegőrzés ellenőrizve |
| WPF Release / Windows x64, saját futtatókörnyezettel | Sikeres fordítás és csomagolás |
| Valódi Chromium böngészős folyamat | Sikeres asztali és 390 px széles mobilnézetben |

A böngészős próba lefedte az érkezés/távozás szinkronját, a vendégszámot, a reptéri választást, a kész és egyéni csomag kosárba helyezését, a demó rendelés mentését, a saját rendelés megjelenését, az adminlink jogosultság szerinti megjelenítését és a vendégként elkezdett választás belépés utáni kosárba helyezését. A mobilnézetben nem volt vízszintes túlcsordulás.

Az adatbázistesztek valódi MariaDB 10.11 tesztpéldányon, a backendtesztek Node.js alatt futottak. Ez nem a felhasználó saját XAMPP-példányának ellenőrzése. A telepítés után a saját gépen is importálni kell az SQL-t, és ellenőrizni a .env adatokat.

A WPF alkalmazás lefordult; a grafikus felület natív Windows alatti futtatását ebben a Linuxos környezetben nem lehetett ellenőrizni. A kiadási ZIP teljes Windows x64 futtatókörnyezetet és az alkalmazás függőségeit tartalmazza. A Windowsos indítás és az admin műveletek kézi próbája még szükséges.

Valódi fizetési szolgáltatót nem kötöttünk be. Az automatikus tesztek bankkártyaadatot nem használnak. A külső képek elérhetősége a szolgáltatóktól és az internetkapcsolattól függ.

## 3.1 WPF-frissítés

A következő ellenőrzések a mostani WPF-módosításhoz tartoznak; a fenti webes és adatbázisos tesztek az előző, változatlan 3.0-s részek ellenőrzései.

- A WPF projekt Windows x64 Release változata újrafordítva, saját futtatókörnyezettel.
- Önálló C# tesztek a memória-gyorsítótár működésére, lejáratára, memóriakorlátjára, a galérialinkekre és a képletöltőre.
- Képletöltési teszt: párhuzamossági korlát, hibás URL, megszakítás, túl nagy válasz, nem képes tartalom.
- Az új MAISON ikon több méretet tartalmazó ICO-erőforrás.
- A WPF felület natív Windows alatti futtatását és vizuális megjelenését ebben a Linuxos környezetben továbbra sem lehetett ellenőrizni.

Windowsos kézi próba: belépés → képes lista → galéria / nagyítás → URL szerkesztése → mentés → frissítés → kategóriaváltás → csomag összetevőinek kiválasztása → kijelentkezés. Próbálj hibás képlinket is: a kezelőfelületnek használhatónak kell maradnia.
