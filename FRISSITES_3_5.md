# MAISON 3.5 – teljes személyes élményfolyamat

## Frissítés

1. Állítsd le a szervert, és készíts teljes phpMyAdmin-exportot a jelenlegi adatbázisodról.
2. Másold be az új projekt fájljait; saját `.env` és WPF `db.env` fájlodat őrizd meg.
3. Saját fiókok/kínálat megőrzéséhez az új forrásokkal futtasd: `npm install`, majd `npm run db:export`. A parancs a jelenlegi adatbázisból elkészíti az új szerkezetet is tartalmazó egyetlen SQL-fájlt.
4. Importáld a `database/maison.sql` fájlt. Új telepítéshez is ugyanez az egyetlen import szükséges. A meglévő rendeléseket és üzeneteket nem törli.
5. `npm start`, böngészőben Ctrl+F5. A WPF-programot is cseréld a 3.5-ös kiadásra; a teljes Windows-csomagot csomagold ki.

A személyes üzenetek, foglalások, mentett összeállítások és rendelések nem részei a GitHubra szánt projektpillanatkép adatainak. Teljes átköltözéshez phpMyAdmin-export kell. A fiókok és a katalógus továbbra is automatikusan menthetők. Valódi fiókokkal privát tárolót használj.

## 1. Foglaltsági naptár és időszűrés

Az Élménycsomagok oldalon érkezés és 1–14 éjszaka alapján kereshetsz szabad csomagokat. A szűrés az apartman és az autó elérhetőségét együtt veszi figyelembe, a kategória- és helyszínszűrővel együtt használható.

A csomagrészletező és a Saját élmény oldalon havi naptár mutatja a választott apartman és autó foglalt napjait. Szabad napra kattintva módosíthatod az érkezést. A távozás napja már lehet a következő rendelés érkezési napja. A teljes időszakot a szerver külön ellenőrzi.

A demó pénztár sikeres mentése azonnal lefoglalja az apartmant és az autót a helyi bemutatórendszerben. A beérkezett, egyeztetés alatt és jóváhagyott rendelések mind foglaltnak számítanak. A lemondott rendelés felszabadítja az időszakot. Nincs automatikus lejárat vagy valós fizetés.

A párhuzamos pénztárak tranzakcióban, az ingatlanok és autók azonos sorrendű sorzárolásával ellenőrzik az ütközést. Egy kosár két tétele sem használhatja ugyanazt az apartmant vagy autót átfedő időszakra. A nyilvános naptár csak dátumokat közöl, ügyféladatokat nem.

A 3.5 előtti demó rendelések visszamenőleg nem hoznak létre foglaltságot. Az új rendelési tételek a `foglalasi_tetelek` táblába kerülnek.

## 2. Rendeléskövetés és WPF-állapotkezelés

A Fiókom oldalon követhető a saját rendelés: Beérkezett → Egyeztetés alatt → Jóváhagyva, illetve Lemondva. A felhasználó saját rendelését megerősítés után lemondhatja. Más fiók rendelését nem módosíthatja.

A WPF Demó rendelések menüjében a részletek mellett állapotválasztó és mentés gomb jelenik meg. Jóváhagyott rendelés csak lemondható; lemondott rendelés nem nyitható újra, új rendelést kell létrehozni. Az állapotváltást a közvetlen MySql.Data adatkezelő is ellenőrzi.

## 3. Vendégenkénti ruházat, méret és ékszer

Minden vendéghez külön férfi/nő választás, ruházat, XS/S/M/L/XL/XXL demóméret és ékszer tartozik. A méretek bemutatóértékek, nem valós méretkészlet. A ruhák és ékszerek mennyiségi készletfoglalása nem része a rendszernek.

Az alapcsomag egy ruházatot és egy ékszerszettet tartalmaz. Az összes vendég választásának napi díjából kivonjuk az alapban szereplő ruházat és ékszer napi díját, majd a különbséget hozzáadjuk az alapárhoz. Saját összeállításnál a 10% személyre szabási díj az így módosított napi alapra érvényes. A reptéri díj továbbra is egyszeri.

A szerver a választott azonosítókból számol, nem fogad el kliensárat. Az aktív tételeket, a méretet és a vendégek számával egyező ruházati lista hosszát ellenőrzi. Az eredmény a kosárban, rendelési pillanatképben és WPF-részletezőben is megmarad. A régi, ruházati lista nélküli kosarak egyetlen alapruházatot tartalmazó korábbi választásként kezelhetők; az új webes felület mindig vendégenkénti listát küld.

## 4. Mentett saját összeállítások

A Saját élmény összesítőjében névvel mentheted a kiválasztott tételeket, vendégopciókat és dátumokat. Fiókonként legfeljebb 20 mentés lehet. A Fiókom oldalon betöltheted vagy megerősítés után törölheted őket.

A mentés nem foglalás és nem árrögzítés. Visszatöltéskor az aktuális kínálat és árak érvényesek; a múltbeli érkezést a felület a mai napra teszi, ezért az időpontot újra ellenőrizd. Törölt vagy inaktív tétel esetén a felület jelzi, hogy a választást módosítani kell.

## 5. Csomag-összehasonlítás

A csomagkártyák Összehasonlítom gombjával legfeljebb három csomag választható. Az alsó sávból elérhető külön oldalon egymás mellett látható az alapár, kategória, helyszín, férőhely és a négy összetevő. Mobilon a táblázat vízszintesen görgethető. A választás a böngészőben marad, nem fiókadat.

## 6. Termékadatlapok és mobilos összesítő

Az összeállító kártyáin az Adatlap és képek link külön részletezőt nyit. A leírás, napi ár, kategória, releváns férőhely/kollekció és a váltogatható képek az aktuális katalógusból jönnek. A képek továbbra is SQL-ben tárolt külső URL-ek.

Mobilon a rögzített alsó sáv mutatja a teljes árat; megnyomva az összesítőhöz navigálhatsz. Asztalon a hosszabb összesítő saját görgetést kap, hogy a vendégadatok, naptár és mentés is elérhető maradjon.

## 7. Profil és adminválaszok

A Fiókom oldalon módosítható a név és a jelszó. Jelszócseréhez a jelenlegi jelszó és az új jelszó kétszeri megadása szükséges. Az új jelszó bcrypt-hashként tárolódik; a többi munkamenet lezárul, az aktuális megmarad. Az e-mail-cím ezen a felületen nem módosítható.

A belépve küldött kapcsolatüzenet a fiók azonosítójához kapcsolódik. A WPF Kapcsolat · üzenetek menüjében az admin 2–4000 karakteres választ menthet. A felhasználó a saját fiókjában látja a választ és dátumát. Nem az e-mail-cím alapján azonosítjuk a jogosultat, így más e-mail-címének beírásával nem szerezhető hozzáférés.

Vendégként is küldhető üzenet, de annak nincs saját fiókban elérhető válaszfolyama. A rendszer e-mailt nem küld. Az adminprogramot használó gépen és a weboldalnál ugyanazt a helyi adatbázist állítsd be.

## Tesztek

`npm test`, `npm run test:frontend`, `npm run test:commerce`. Az új `npm run test:experience` kizárólag külön, `test` végű adatbázisnévvel fut: ideiglenes fiókokkal ellenőrzi a vendégárakat, tulajdonosvédelmet, párhuzamos foglalást, naptárt, lemondást és profilmódosítást. A teszt saját fiókjait törli. A WPF adatbázisteszt a válasz- és állapotkezelést is vizsgálja.
