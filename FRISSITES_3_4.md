# MAISON 3.4 – SQL-pillanatkép, Rólunk és Kapcsolat

## Frissítés

1. Állítsd le a Node szervert. A jelenlegi adatbázisodról készíts phpMyAdmin-exportot.
2. Ha a jelenlegi fiókokat és saját kínálatot már a frissítés előtt meg szeretnéd őrizni az egyetlen projekt-SQL-ben, másold be az új forrásokat, őrizd meg a saját `.env` fájlodat, és futtasd: `npm install`, majd `npm run db:export`. Ez a saját adatbázisodból állítja össze a `database/maison.sql` fájlt.
3. Ezt az egyetlen `database/maison.sql` fájlt importáld phpMyAdminban. Létrehozza az új `kapcsolat_uzenetek` táblát is. A meglévő fiókok, munkamenetek és üzenetek törlésére nem ad ki parancsot.
4. `npm start`, majd Ctrl+F5 a böngészőben.
5. A WPF-programot is cseréld a 3.4-es kiadásra: adminfiókkal a Fiókom oldalon letölthető. A ZIP-et teljesen csomagold ki; a saját `db.env` fájlodat őrizd meg.

Új telepítéskor elegendő a mellékelt SQL importálása, a `.env.example` beállítása és az `npm install` / `npm start`.

## Automatikus SQL-mentés

Alapértelmezésben a futó Node szerver frissíti a `database/maison.sql` fájlt. A webes változtatások után rövid késleltetéssel, a közvetlen WPF/MySql.Data és CMD-módosítások után legfeljebb az ötmásodperces ellenőrzés következő körében készül új pillanatkép. A változatlan adat nem írja újra a fájlt. A mentés ideiglenes fájlba készül, majd átnevezéssel váltja a korábbi fájlt.

A mentett adatok: kategóriák, ingatlanok, autók, ruhák, ékszerek, csomagok és a fiókok neve, e-mail-címe, jelszóhashe, szerepe. A képlinkek olvasható URL-ek maradnak az SQL-ben. Nyers jelszó nincs a fájlban. Másik gépen importálás után az exportált fiók az eredeti jelszavával használható. A fiókok e-mail-cím szerint állnak helyre; az új gép eltérő azonosítója nem írhat át egy másik fiókot.

Ez projektpillanatkép, nem a teljes adatbázis biztonsági mentése. Munkamenetek, kapcsolatüzenetek, kedvencek, érdeklődések és rendelések nem kerülnek az exportadatok közé. Teljes biztonsági mentést phpMyAdmin-exporttal készíts. A pillanatkép nem töröl a céladatbázisból olyan rekordot, amely a mentésben nem szerepel; teljesen pontos másolathoz friss adatbázisba importálj.

Valódi fiókokkal privát GitHub-tárolót használj. A jelszóhash is érzékeny adat. Nyilvános, csak kínálatot tartalmazó exporthoz állítsd a `.env` fájlban: `SQL_EXPORT_ACCOUNTS=false`, majd futtasd: `npm run db:export`. Az automatikus mentés teljes letiltása: `SQL_AUTO_EXPORT=false`.

A szerver leállítása után is készíthetsz friss mentést: `npm run db:export`. Push előtt ezt érdemes futtatni, majd a `git diff -- database/maison.sql` paranccsal ellenőrizni a változásokat. A program nem pushol automatikusan.

Ha az SQL-fájl írása sikertelen, az adatbázisban végzett művelet megmarad, és a konzol exporthibát jelez. Ellenőrizd az írásjogot, majd futtasd újra az exportparancsot.

## Rólunk

Részletes bemutatkozás a négy területről: apartmanok, autók, ruházat, ékszerek. A három kínálati szint, a saját összeállítás, az érkezési opciók, valamint az iskolai projekt és a valódi szolgáltatás közötti különbség is szerepel az oldalon.

## Kapcsolat

Új oldal: `kapcsolat.html`. Név, e-mail-cím, tárgy, üzenet és hozzájárulás küldhető. Az űrlap a `POST /api/kapcsolat` végponton tárolja az adatokat; siker esetén visszaadja a mentett üzenet azonosítóját. E-mailt nem küld.

Az üzenetek az új WPF-ben a **Kapcsolat · üzenetek** menüpontban olvashatók. Az admin név, e-mail, tárgy, üzenetszöveg és dátum alapján tud tájékozódni, keresni. A Frissítés gomb az új üzeneteket is betölti. A közvetlen MySql.Data lekérdezés ugyanúgy ellenőrzi az adminszerepet, mint a többi művelet. A webes `GET /api/admin/kapcsolat` végpont is kizárólag adminnak érhető el. A listák a legutóbbi 200 üzenetet mutatják.

Az API ellenőrzi a mezőhosszakat és az e-mail-címet; paraméterezett INSERT-et használ. A véletlen dupla kattintást az űrlap kezeli. Egyszerű, folyamatmemóriában tárolt limit védi: IP-címenként 5 érvényes küldés / 10 perc; ez szerverújraindításkor nullázódik. Nyilvános szolgáltatáshoz további üzemeltetési védelem szükséges.

Google Maps-beágyazás: Ganz Ábrahám Két Tanítási Nyelvű Technikum, 1195 Budapest, Üllői út 303. Az iskola a projekt helyszíne, nem MAISON-üzlet. Forrás: https://www.ganziskola.hu/rolunk/elerhetoseg
