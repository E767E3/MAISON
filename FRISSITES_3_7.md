# MAISON 3.7 – kényelmesebb összeállítás és részletesebb választás

## Frissítés

1. Állítsd le a webes Node szervert és a WPF-et. Készíts teljes phpMyAdmin-exportot a jelenlegi adatbázisodról, és őrizd meg a régi projektmappát.
2. Másold be az új projektet. Saját `.env` és WPF `db.env` fájlodat tartsd meg; ezek helyett csak mintafájl van a kiadásban.
3. A projekt gyökerében futtasd: `npm install`. A függőségek a 3.6-os verzióhoz képest nem változtak, a PDFKit továbbra is szükséges.
4. Importáld az új kiadás egyetlen `database/maison.sql` fájlját. Ez frissíti a meglévő adatbázist is. Az alapértelmezett név `maison_projekt`; eltérő névnél a CREATE DATABASE és USE sorokat is módosítsd. Az új oszlopok feltételesen jönnek létre, a meglévő személyes adatok megmaradnak.
5. `npm start`, majd a böngészőben Ctrl+F5. A teljes új Windows-admincsomagot csomagold ki; a saját `db.env` fájlodat másold át.
6. Ellenőrzés után `npm run db:export` paranccsal frissítheted az aktuális kínálatot és a beállítás szerint a fiókokat tartalmazó SQL-pillanatképet.

A személyes üzenetek, kosarak, mentések, rendelések, foglalások, olvasottságok és adminnapló tartalma nem része a GitHubra szánt projektpillanatképnek. Teljes gépköltöztetéshez phpMyAdmin-export kell. A fiókok opcionálisan bcrypt-hashsel állíthatók helyre; az exportbeállítások a korábbi verzió szerint működnek. A képek külső URL-ként maradnak az SQL-ben; a katalógusfotókhoz internet kell.

## 1. Négy lépéses összeállító

A Saját élmény és a válogatott csomag részletezőjén ugyanaz a négy lépés segít:

1. Mikor és kikkel? Érkezés, éjszakák, távozás, vendégszám és foglaltsági naptár.
2. Hol és mivel? Apartman és autó, valamint másik szabad időpont és hasonló tételek keresése.
3. A személyes stílusotok. Vendégkártyák, nem, ruházat, méret, ékszer; saját összeállításnál a kollekciók kártyái is itt vannak.
4. Utolsó részletek. A választások összefoglalója, reptéri mód és opcionális járatadat.

A Tovább gomb ellenőrzi az adott lépés mezőit. Későbbi lépésre a fejlécből is csak az előzők ellenőrzésével lehet eljutni. Visszalépéskor az eddigi DOM-mezőértékek megmaradnak. Ez nem teljes, oldalfrissítést is túlélő automatikus űrlapmentés; hosszabb tárolásra a meglévő Saját összeállítás mentése szolgál.

Asztalon az árösszesítő oldalt követi a folyamatot. Mobilon a meglévő alsó ársávból az összesítőhöz lehet ugrani. A kosárba helyezés és a mentési gombok az utolsó lépésnél jelennek meg. A lépésváltás címsorra helyezi a fókuszt. A navigáció közbeni hosszú gördülést visszafogtuk, a képek finom animációi megmaradtak.

A válogatott csomag apartmanja és autója rögzített. A Tételeket cserélek, a részleteket megtartom gomb saját összeállításba visz át, megtartva a dátumot, vendégadatokat, ruházatot és reptéri választást. Ekkor a saját összeállítás 10%-os díja érvényes; ezt a felület előre jelzi.

## 2. Részletes ármagyarázat

Az összesítő külön sorolja az apartman és az autó napi díját, minden vendég ruházatának és ékszerének napi költségét, a személyre szabási díjat, az egyszeri reptéri szolgáltatást és a teljes időszak végösszegét. A napi díjak és az egyszeri összeg nincsenek összekeverve.

A válogatott csomag eredeti ára eltérhet a négy tétel külön árának összegétől. Ezt külön Csomagár korrekciója sor mutatja, így az összesítő összege megegyezik a szerver számításával. Ez lehet negatív kedvezmény is. Saját összeállításnál nincs csomagár-korrekció, a vendégek választásaival módosított napi alapra számítunk 10%-ot, egész forintra kerekítve.

Az opciók alatt a teljes napi díj változása is látszik, a 10% kerekítését figyelembe véve. A globális ruha/ékszer választása az első vendég választását módosítja; a többi vendég saját kártyája megmarad. A mentett végösszeget továbbra is az adatbázis adataiból számoló szerver határozza meg, nem a böngésző által küldött ár.

## 3. Kosártétel szerkesztése

A kosár Szerkesztés linkje visszatölti az adott tétel teljes választását: komponensek, dátum, éjszakák, vendégek, nemek, méretek, ruházat, ékszerek, reptéri mód és járatadat. A szerkesztési sáv egyértelműen jelzi, hogy meglévő tételen dolgozol. Mégsem esetén a kosárba térhetsz vissza.

A mentés `PUT /api/kosar/:id` kérést küld. Ugyanaz a rekordazonosító marad; nem egy új POST hoz létre másolatot. A szerver bejelentkezést és tulajdonost ellenőriz, tranzakcióban ugyanazzal a felhasználózárral dolgozik, mint a pénztár. Hibás adat vagy időpontütközés esetén a régi választás változatlanul megmarad.

A már nem érvényes kosártételnél Javítás és szerkesztés link is elérhető. Megszűnt termék helyett új választás szükséges; hiányzó választást az űrlap ellenőrzése jelzi. Ha egy régi csomag már nem elérhető, a saját összeállítóban javítható a választás, annak aktuális árazásával. A szerkesztő nem foglalja le előre a kiválasztott időszakot.

## 4. Vendégkártyák és másolás

A vendégkártyák összecsukhatók. A fejléc mutatja a sorszámot, a kiválasztott nemet, méretet és ékszert. A még hiányzó nem külön jelzést kap. A második vendégtől Az előző vendég választásainak másolása gomb elérhető: nemet, ruházatot, méretet és ékszert másol, majd az árat újraszámolja.

Hiba esetén a megfelelő vendégkártya megnyílik és az érintett mező fókuszt kap. A vendégszám csökkentése eltávolítja a megszűnő vendégek mezőit; az első, megmaradó vendégek választásai megőrződnek. Kisebb apartman kiválasztása önmagában nem törli a vendégeket: a férőhelykorlátot jelzi, a léptetés és a szerver is ellenőrzi.

## 5. Szűrők és eltávolítható címkék

Az Élménycsomagok oldalon a kategória, helyszín és rendezés mellett vendégszám, medence, terasz és garázs szerint is szűrhetsz. A keresés a szerveren, paraméterezett SQL-lel fut; a checkboxok a kapcsolt ingatlan valódi adatmezőire szűrnek. Több felszereltség együttes kiválasztása ÉS kapcsolatot jelent.

Az aktív feltételek eltávolítható címkékben látszanak, a dátumos szabadcsomag-szűrővel együtt. Az eredményszám a ténylegesen látható csomagokat mutatja. Ár szerint növekvő és csökkenő rendezés továbbra is használható. Az Összes csomag mutatása visszaállítja a feltételeket.

SQL: `ingatlanok.medence`, `ingatlanok.terasz`, `ingatlanok.garazs`, mindhárom 0/1 értékű oszlop. A WPF ingatlanszerkesztőben külön Igen/Nem mezők vannak. Az első migráció a mintatételekhez bemutatóértékeket rendel; későbbi import nem állítja vissza a módosított felszereltséget. A fotók nem bizonyítják a bemutató ingatlanok tulajdonságait.

## 6. Elérhető alternatívák

A második lépés keresőgombja `POST /api/alternativak` kéréssel kérdez. A szerver ellenőrzi a dátumot, az 1–14 éjszakát, az aktív autót/apartmant és az 1–30 vendéget. Ügyféladat vagy rendelésazonosító nem kerül a nyilvános válaszba.

Azonos időszakra legfeljebb három másik aktív autót és három, megfelelő férőhelyű apartmant ajánl, az eredeti napi ártól való abszolút eltérés szerint rendezve. Külön jelzi, ha az eredeti apartman vagy autó foglalt/túl kicsi. Az egyes alternatív tételek önmagukban szabadok; ha mindkét eredeti tétel foglalt, mindkettőt cserélni kell.

Az eredeti apartman és autó számára a következő 30 napban legfeljebb három közös szabad érkezési időpontot keres azonos tartózkodási hosszal. Egy lehetőség kiválasztása megőrzi a többi választást, de nem foglal le semmit. A végleges helyi demómentéskor a szerver újra ellenőriz, párhuzamos pénztárnál a meglévő zárolás marad érvényes.

Válogatott csomag tételcseréje saját összeállításra vált 10%-os díjjal. A kosárból indított szerkesztéskor az átváltás is ugyanazt a kosártételt frissíti. A kereső kézi gombbal működik, nem küld minden billentyűleütésre új kérést.

## 7. Megjelenés és galéria

Krém–mélyzöld–arany részletek, új lépésjelző, egységesített mezők és kártyák, állandó képarányok és árkülönbség-címkék segítik a döntést. A csomaglista kezdeti keresésénél kártyavázak mutatják a betöltést. Meglévő találatokat nem cserélünk minden kereséskor villogó vázakra. A csökkentett mozgást kérő rendszerbeállítás az animációkat visszafogja.

A galériák Nagyítás gombja a böngésző ablakát kitöltő natív párbeszédet nyit. Ez nem kényszeríti az operációs rendszer teljes képernyős módját. Jobb/bal nyíl, előző/következő gomb és mobilon oldalirányú ujjmozdulat lapoz; Escape bezárja. A függőleges érintés és a kétujjas nagyítás nem lapozás. Bezáráskor a fókusz visszatér a megnyitó elemhez. A termékoldal borítója is nagyítható.

## 8. Mező melletti visszajelzések

A hibák a címkéhez tartozó mező mellett jelennek meg, `aria-invalid` és `aria-describedby` kapcsolattal. Javításkor frissülnek. Hiányos lépésnél az első hibás mezőhöz vezet a felület, szükség esetén a vendégkártyát is kinyitja. A nem foglalási űrlapok natív ellenőrzési hibáit is mező melletti jelzés egészíti ki; a szerverellenőrzés megmarad.

Sikeres másolást, tételcserét és kosármódosítást visszajelzés követ. A személyes adatok nem kerülnek az URL-be: az URL csak a kosártétel azonosítóját tartalmazza; a betöltés jogosultságellenőrzött. A csomagból saját összeállításba történő egyszeri átvitel böngészőfülön belüli sessionStorage-adatot használ.

## Forrás és tesztelés

- `public/comfort.js`, `comfort.css`: lépéses felület, ármagyarázat, vendégkártya, szűrőcímkék, szerkesztő, alternatívák, galéria és mezőhibák.
- `public/app.js`, `commerce.js`, `journey.js`, `gallery.js`, `script.js`: a meglévő működés integrációja.
- `services/comfort-routes.js`: szabad alternatívák. `services/cart-routes.js`: saját tétel betöltése és tranzakciós módosítása.
- `server.js`: szerveres vendég/felszereltségszűrés és adminmezők.
- `database/maison.sql`, `services/sql-schema.js`: egyfájlos migráció és export.
- `desktop/MAISON.Admin`: MySql.Data alapú felszereltségszerkesztés és ellenőrzés.
- `npm run test:comfort`: 24 új HTTP/MySQL ellenőrzés. Csak elkülönített, test végű adatbázisnévvel futtatható.
- A konkrét kiadási ellenőrzések: `ELLENORZES_3_7.md`.

A 3.6-os ajánló, értesítések, HU/EN, PDF és WPF-áttekintő továbbra is elérhető. Az új webes feliratok is bekerültek az angol szótárba. A projekt helyi iskolai demó, valódi fizetés nem történik.
