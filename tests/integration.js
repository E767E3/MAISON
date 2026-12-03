// Saját, véletlen nevű tesztfiókkal és tesztrekordokkal dolgozik; ezeket a végén törli.
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { app, db } = require("../server");
const sql = (query, params = []) =>
  new Promise((resolve, reject) =>
    db.query(query, params, (err, rows) => (err ? reject(err) : resolve(rows))),
  );
let server, userId, guestRequestId, assetId;
let count = 0;
function check(value, message) {
  assert.ok(value, message);
  count++;
  console.log("OK " + count + ": " + message);
}
async function main() {
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const base = "http://127.0.0.1:" + server.address().port;
  let cookie = "";
  async function call(
    url,
    method = "GET",
    body,
    withCookie = true,
    extra = {},
  ) {
    const res = await fetch(base + url, {
      method,
      headers: {
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(withCookie && cookie ? { Cookie: cookie } : {}),
        ...extra,
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const next = res.headers.get("set-cookie");
    if (next) cookie = next.split(";")[0];
    let json;
    try {
      json = await res.json();
    } catch {
      json = {};
    }
    return { status: res.status, json };
  }
  let result = await call("/api/status");
  check(
    result.status === 200 && result.json.data.adatbazis === "maison_projekt",
    "Valódi MySQL / MariaDB kapcsolat",
  );
  result = await call("/api/katalogus");
  check(result.status === 200, "Katalógus API válaszol");
  const catalog = result.json.data;
  check(
    catalog.csomagok.length === 12 && catalog.tetelek.length === 48,
    "12 csomag és 48 bérlési tétel",
  );
  check(
    new Set(catalog.tetelek.map((t) => t.kep)).size === 48,
    "48 különböző képútvonal",
  );
  for(const item of catalog.tetelek){
    check(new URL(item.kep).protocol==='https:' && item.kep.length<=2048, 'MySQL teljes internetes képlink: '+item.tipus+' #'+item.id);
  }
  check(new Set(catalog.tetelek.map(t=>t.kep)).size===48,'48 eltérő internetes képlink');
  result = await call(
    "/api/csomagok/kereses?kategoria=signature&helyszin=ETYEK",
  );
  check(
    result.json.data.length === 1 && result.json.data[0].slug === "hills",
    "Paraméterezett kategória és helyszínszűrés",
  );
  result = await call("/api/csomagok/kereses?sorrend=asc");
  check(
    result.json.data.every((p, i, arr) => !i || p.ar >= arr[i - 1].ar),
    "Numerikus ár szerinti rendezés",
  );
  result = await call(
    "/api/csomagok/kereses?kategoria=" + encodeURIComponent("' OR 1=1 --"),
  );
  check(
    result.json.data.length === 0,
    "SQL injection próbánál nincs bővített találat",
  );
  const next = new Date();
  next.setDate(next.getDate() + 7);
  const date = next.toISOString().slice(0, 10);
  const selection = {
    ingatlan_id: 1,
    auto_id: 1,
    ruha_id: 1,
    ekszer_id: 1,
    erkezes: date,
    ejszakak: 2,
  };
  result = await call("/api/arak", "POST", { ...selection, osszeg: 1 });
  check(
    result.json.data.osszeg === 327800,
    "Szerver újraszámol, hamis kliensár figyelmen kívül marad",
  );
  result = await call("/api/arak", "POST", {
    csomag_id: 1,
    erkezes: date,
    ejszakak: 2,
  });
  check(
    result.json.data.osszeg === 298000 && result.json.data.napi_felar === 0,
    "Kész csomagnál nincs egyedi díj",
  );
  result = await call("/api/arak", "POST", { ...selection, ejszakak: 2.5 });
  check(result.status === 400, "Tört éjszakaszám elutasítva");
  result = await call("/api/arak", "POST", {
    ...selection,
    erkezes: "2027-02-31",
  });
  check(result.status === 400, "Nem létező dátum elutasítva");
  result = await call("/api/arak", "POST", { ...selection, auto_id: 999999 });
  check(result.status === 404, "Hiányzó tétel elutasítva");
  result = await call("/api/arak", "POST", selection, true, {
    Origin: "https://rossz-pelda.invalid",
  });
  check(result.status === 403, "Idegen eredetű írás tiltott");
  result = await call("/api/erdeklodesek");
  check(
    result.status === 401,
    "Más érdeklődései belépés nélkül nem olvashatók",
  );
  result = await call(
    "/api/erdeklodesek",
    "POST",
    {
      ...selection,
      nev: "Teszt Vendég",
      email: "guest@example.com",
      uzenet: "integrációs próba",
      elfogadva: true,
    },
    false,
  );
  guestRequestId = result.json.data?.id;
  check(
    result.status === 201 && guestRequestId,
    "Vendégérdeklődés valóban adatbázisba mentve",
  );
  const email = "maison-test-" + crypto.randomUUID() + "@example.com";
  const password = "TesztJelszo123!";
  result = await call("/api/regisztracio", "POST", {
    nev: "Integrációs Teszt",
    email,
    jelszo: password,
  });
  userId = result.json.data?.id;
  check(
    result.status === 201 && userId,
    "Regisztráció létrehoz MySQL-felhasználót",
  );
  const rows = await sql("SELECT jelszo_hash FROM felhasznalok WHERE id=?", [
    userId,
  ]);
  check(
    rows[0].jelszo_hash !== password && rows[0].jelszo_hash.startsWith("$2b$12$"),
    "A jelszó sózott hashként tárolódik",
  );
  result = await call("/api/regisztracio", "POST", {
    nev: "Teszt",
    email,
    jelszo: password,
  });
  check(result.status === 409, "Ismétlődő e-mail elutasítva");
  result = await call("/api/bejelentkezes", "POST", {
    email,
    jelszo: "rossz-jelszo",
  });
  check(result.status === 401, "Hibás belépés elutasítva");
  result = await call("/api/bejelentkezes", "POST", {
    email,
    jelszo: password,
  });
  check(
    result.status === 200 && cookie.startsWith("maison_session="),
    "Működő belépés és munkamenet cookie",
  );
  result = await call("/api/fiok");
  check(
    result.json.data.id === userId,
    "Munkamenetből a saját fiók visszaolvasható",
  );
  result = await call("/api/kedvencek", "POST", { slug: "city" });
  check(result.status === 201, "Kedvenc adatbázisba menthető");
  result = await call("/api/kedvencek");
  check(result.json.data.includes("city"), "Kedvenc visszaolvasható");
  result = await call("/api/erdeklodesek", "POST", {
    ...selection,
    nev: "Integrációs Teszt",
    email,
    elfogadva: true,
  });
  check(result.status === 201, "Belépett ügyfél érdeklődése mentve");
  result = await call("/api/erdeklodesek");
  check(
    result.json.data.length === 1 && result.json.data[0].osszeg === 327800,
    "Csak saját érdeklődés látható, a vendégkérés nem",
  );
  result = await call("/api/kezelo/autok");
  check(result.status === 403, "Ügyfél nem kezelhet katalógust");
  await sql("UPDATE felhasznalok SET szerep='admin' WHERE id=?", [userId]);
  result = await call("/api/kezelo/autok");
  check(
    result.status === 200 && result.json.data.length === 12,
    "Admin hozzáfér a katalógushoz",
  );
  const asset = {
    nev: "Teszt autó - törlendő",
    kategoria: "essential",
    ar: 12345,
    leiras: "Integrációs tesztrekord",
    kep: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1000&q=82",
    aktiv: 1,
  };
  result = await call("/api/kezelo/autok", "POST", asset);
  assetId = result.json.data?.id;
  check(result.status === 201 && assetId, "POST új katalógustétel");
  result = await call("/api/kezelo/autok/" + assetId, "PATCH", { ar: 23456 });
  check(
    result.json.data.ar === 23456 && result.json.data.nev === asset.nev,
    "PATCH csak a megadott mezőt módosítja",
  );
  result = await call("/api/kezelo/autok/" + assetId, "PUT", {
    ...asset,
    ar: 34567,
  });
  check(result.json.data.ar === 34567, "PUT teljes tételmódosítás");
  result = await call("/api/kezelo/autok/1", "DELETE");
  check(result.status === 409, "Hivatkozott tétel nem törölhető");
  result = await call("/api/kezelo/autok/" + assetId, "DELETE");
  check(result.status === 200, "DELETE nem hivatkozott teszttételt töröl");
  assetId = null;
  result = await call("/api/kijelentkezes", "POST");
  check(result.status === 200, "Kijelentkezés");
  result = await call("/api/fiok");
  check(
    result.json.data === null,
    "A kijelentkezett munkamenet már nem érvényes",
  );
  for (const file of [
    "index.html",
    "csomagok.html",
    "csomag.html",
    "osszeallito.html",
    "rolunk.html",
    "kedvencek.html",
    "bejelentkezes.html",
    "regisztracio.html",
    "fiok.html",
    "kosar.html",
    "penztar.html",
  ]) {
    const r = await fetch(base + "/" + file);
    check(r.status === 200, "Statikus oldal elérhető: " + file);
  }
  for (const file of ["/kezelo.html", "/kezelo.js", "/downloads/MAISON_Admin_Windows.zip", "/.env", "/server.js", "/database/maison.sql"]) {
    const r = await fetch(base + file);
    check(r.status === 404, "Privát szerverfájl nem tölthető le: " + file);
  }
  console.log(
    "\nSIKERES INTEGRÁCIÓ: " + count + " ellenőrzés, tényleges MySQL és HTTP.",
  );
}
main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    try {
      if (assetId) await sql("DELETE FROM autok WHERE id=?", [assetId]);
      if (guestRequestId)
        await sql("DELETE FROM erdeklodesek WHERE id=?", [guestRequestId]);
      if (userId) {
        await sql("DELETE FROM erdeklodesek WHERE felhasznalo_id=?", [userId]);
        await sql("DELETE FROM felhasznalok WHERE id=?", [userId]);
      }
    } catch (err) {
      console.error("Tesztadat-takarítás:", err.message);
      process.exitCode = 1;
    }
    if (server) await new Promise((resolve) => server.close(resolve));
    db.end();
  });
