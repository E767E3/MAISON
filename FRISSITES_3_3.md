# MAISON 3.3 – egy import, új megjelenés

1. A meglévő adatbázisról készíts phpMyAdmin-exportot.
2. Kizárólag a `database/maison.sql` fájlt importáld. Új adatbázist is létrehoz; a korábbi MAISON 2.x/3.x adatbázis hiányzó oszlopait és tábláit is hozzáadja.
3. Saját `.env` és WPF `db.env` fájlodat őrizd meg. Az új fájlokat a projekted megfelelő helyére másold.
4. `npm install`, majd `npm start`. Frissítsd a böngészőt Ctrl+F5-tel.

A fájl ismét importálható, a rekordok nem duplázódnak. A saját fiókokat és rendeléseket nem törli. A korábbi gyári mintatételek néhány képét és kollekciócímkéjét javítja, a saját egyedi rekordok és többképes galériák megmaradnak.

Krém/homok világos téma, mély zöld sötét téma, új szerkesztett főoldal, lebegő keresősáv, egységes lekerekített kártyák, megújult űrlapok, finom belépő animációk. A korábbi témaválasztást megőrzi. Csökkentett mozgás beállításnál az animációk kikapcsolnak. A képek továbbra is külső SQL-URL-ek, nincsenek katalógusképek a public mappában.

WPF, bcrypt, kosár, demó pénztár és a vendégopciók működése megmarad. A pénztár nem von le pénzt.
