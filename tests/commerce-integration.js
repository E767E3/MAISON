// Valódi HTTP + MySQL. Saját ideiglenes fiókok; a végén takarít.
const assert = require("node:assert/strict");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { promisify } = require("util");
const { app, db } = require("../server");
const sql = (q, p = []) =>
  db
    .promise()
    .query(q, p)
    .then(([rows]) => rows);
let server,
  checks = 0;
const users = [];
const check = (condition, label) => {
  assert.ok(condition, label);
  console.log("OK " + ++checks + ": " + label);
};
async function main() {
  server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  const base = "http://127.0.0.1:" + server.address().port;
  async function call(url, method = "GET", body, cookie = "") {
    const res = await fetch(base + url, {
      method,
      headers: {
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(cookie ? { Cookie: cookie } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const contentType = res.headers.get("content-type") || "";
    const data =
      method === "HEAD"
        ? null
        : contentType.includes("application/json")
          ? await res.json()
          : await res.arrayBuffer();
    return {
      status: res.status,
      json: data,
      cookie: (res.headers.get("set-cookie") || "").split(";")[0],
      type: contentType,
    };
  }
  const password = "Teszt12345á";
  const email = "maison-v3-" + crypto.randomUUID() + "@example.com";
  let r = await call("/api/regisztracio", "POST", {
    nev: "Kosár Teszt",
    email,
    jelszo: password,
  });
  users.push(r.json.data.id);
  check(r.status === 201, "Új bcrypt fiók létrejött");
  let rows = await sql("SELECT jelszo_hash FROM felhasznalok WHERE id=?", [
    users[0],
  ]);
  check(
    /^\$2b\$12\$/.test(rows[0].jelszo_hash),
    "Új jelszó bcrypt, 12-es költségtényező",
  );
  r = await call("/api/bejelentkezes", "POST", { email, jelszo: password });
  const cookie = r.cookie;
  check(r.status === 200, "Bcrypt belépés");
  for (const method of ["GET", "HEAD"]) {
    r = await call("/api/admin/letoltes", method);
    check(r.status === 403, "Vendég nem tölthet le WPF csomagot: " + method);
    r = await call("/api/admin/letoltes", method, undefined, cookie);
    check(r.status === 403, "Ügyfél nem tölthet le WPF csomagot: " + method);
  }
  r = await call("/api/kezelo/autok", "GET", undefined, cookie);
  check(r.status === 403, "Ügyfél nem használhatja az admin API-t");
  r = await call("/api/kosar");
  check(r.status === 401, "Vendég nem olvashat adatbázisos kosarat");
  const arrival = new Date();
  arrival.setUTCDate(arrival.getUTCDate() + 10);
  const body = {
    csomag_id: 1,
    erkezes: arrival.toISOString().slice(0, 10),
    ejszakak: 2,
    vendegszam: 2,
    vendegek: ["ferfi", "no"],
    utazas: "transzfer",
    jarat: "W6 1234 14:30",
  };
  r = await call("/api/arak", "POST", { ...body, osszeg: 1, utazas_dij: 0 });
  check(
    r.status === 200 && r.json.data.osszeg === 323000,
    "Szerverár: 298 000 csomag + egyszeri 25 000 Ft, hamis kliensár figyelmen kívül",
  );
  r = await call("/api/arak", "POST", {
    ...body,
    vendegszam: 3,
    vendegek: ["no", "no", "no"],
  });
  check(r.status === 400, "Férőhely túllépése elutasítva");
  r = await call("/api/arak", "POST", { ...body, tavozas: "2000-01-01" });
  check(r.status === 400, "Ellentmondó távozás elutasítva");
  r = await call("/api/kosar", "POST", body, cookie);
  const item = r.json.data?.id;
  check(r.status === 201 && item, "Kosártétel mentése");
  r = await call("/api/kosar", "GET", undefined, cookie);
  check(
    r.json.data.tetelek.length === 1 && r.json.data.osszeg === 323000,
    "Kosár újraszámolva visszatöltve",
  );
  r = await call("/api/arak", "POST", {
    ...body,
    csomag_id: null,
    ingatlan_id: 1,
    auto_id: 1,
    ruha_id: 1,
    ekszer_id: 1,
    utazas: "repteri_auto",
  });
  check(
    r.status === 200 && r.json.data.osszeg === 362800,
    "Egyéni összeállítás: 10% + egyszeri reptéri autódíj",
  );
  const otherEmail = "maison-v3-other-" + crypto.randomUUID() + "@example.com";
  r = await call("/api/regisztracio", "POST", {
    nev: "Másik Teszt",
    email: otherEmail,
    jelszo: password,
  });
  users.push(r.json.data.id);
  r = await call("/api/bejelentkezes", "POST", {
    email: otherEmail,
    jelszo: password,
  });
  const otherCookie = r.cookie;
  r = await call("/api/kosar/" + item, "DELETE", undefined, otherCookie);
  check(r.status === 404, "Más kosártétel nem törölhető");
  r = await call("/api/kosar", "GET", undefined, otherCookie);
  check(r.json.data.tetelek.length === 0, "Kosarak fiókonként elkülönülnek");
  // Inaktiválás és kapacitásváltozás csak egy saját teszt-ingatlanon.
  const [original] = await sql("SELECT * FROM ingatlanok WHERE id=1");
  const created = await sql(
    "INSERT INTO ingatlanok (nev,helyszin,kategoria,ar,ferohely,leiras,kep,kepek_json,aktiv) VALUES (?,?,?,?,?,?,?,?,?)",
    [
      "V3 teszt",
      original.helyszin,
      original.kategoria,
      original.ar,
      2,
      "Teszt",
      original.kep,
      original.kepek_json,
      1,
    ],
  );
  try {
    const custom = {
      ...body,
      csomag_id: null,
      ingatlan_id: created.insertId,
      auto_id: 1,
      ruha_id: 1,
      ekszer_id: 1,
    };
    r = await call("/api/kosar", "POST", custom, cookie);
    const customId = r.json.data.id;
    await sql("UPDATE ingatlanok SET ferohely=1 WHERE id=?", [
      created.insertId,
    ]);
    r = await call("/api/kosar", "GET", undefined, cookie);
    check(
      r.json.data.ervenyes === false && r.json.data.tetelek.some((i) => i.hiba),
      "Kapacitásváltozás után hibás kosártétel",
    );
    const bad = {
      nev: "Teszt Elek",
      email,
      demo_elfogadva: true,
      kulcs: crypto.randomUUID(),
      elvart_osszeg: 323000,
    };
    r = await call("/api/penztar/demo", "POST", bad, cookie);
    check(r.status === 409, "Hibás tétellel nem zárható a pénztár");
    await call("/api/kosar/" + customId, "DELETE", undefined, cookie);
  } finally {
    await sql("DELETE FROM ingatlanok WHERE id=?", [created.insertId]);
  }
  const checkout = {
    nev: "Teszt Elek",
    email,
    demo_elfogadva: true,
    kulcs: crypto.randomUUID(),
    elvart_osszeg: 323000,
  };
  r = await call(
    "/api/penztar/demo",
    "POST",
    { ...checkout, elvart_osszeg: 1 },
    cookie,
  );
  check(r.status === 409, "Eltérő megtekintett összeg új ellenőrzést kér");
  r = await call(
    "/api/penztar/demo",
    "POST",
    { ...checkout, demo_elfogadva: false },
    cookie,
  );
  check(r.status === 400, "Demó elfogadása szükséges");
  r = await call(
    "/api/penztar/demo",
    "POST",
    { ...checkout, kartyaszam: "NEM-VALODI" },
    cookie,
  );
  check(r.status === 400, "Bankkártyamezőket az API sem fogad");
  const results = await Promise.all([
    call("/api/penztar/demo", "POST", checkout, cookie),
    call("/api/penztar/demo", "POST", checkout, cookie),
  ]);
  check(
    results.every((r) => [200, 201].includes(r.status)) &&
      results[0].json.data.id === results[1].json.data.id,
    "Párhuzamos ismételt pénztárkérés csak egy rendelés",
  );
  const orderId = results[0].json.data.id;
  r = await call("/api/kosar", "GET", undefined, cookie);
  check(
    r.json.data.tetelek.length === 0,
    "Sikeres demó mentés kiüríti a kosarat",
  );
  r = await call("/api/rendelesek", "GET", undefined, cookie);
  check(
    r.json.data.length === 1 &&
      r.json.data[0].demo &&
      r.json.data[0].tetelek[0].opciok.jarat === body.jarat,
    "Rendelési pillanatkép megtartja az opciókat",
  );
  r = await call("/api/rendelesek", "GET", undefined, otherCookie);
  check(r.json.data.length === 0, "Másik fiók nem látja a rendelést");
  await sql("UPDATE felhasznalok SET szerep='admin' WHERE id=?", [users[0]]);
  r = await call("/api/admin/letoltes", "HEAD", undefined, cookie);
  check(
    r.status === 200,
    "CMD-vel előléptetett admin letöltheti a kész WPF ZIP-et",
  );
  r = await call("/api/admin/letoltes", "GET", undefined, cookie);
  check(
    r.status === 200 &&
      new Uint8Array(r.json)[0] === 80 &&
      new Uint8Array(r.json)[1] === 75,
    "WPF letöltés valódi ZIP",
  );
  r = await call("/api/kezelo/demo-rendelesek", "GET", undefined, cookie);
  check(
    r.json.data.some((o) => o.id === orderId),
    "Demó rendelés megjelenik az admin API-ban",
  );
  await sql("UPDATE felhasznalok SET szerep='ugyfel' WHERE id=?", [users[0]]);
  r = await call("/api/admin/letoltes", "HEAD", undefined, cookie);
  check(
    r.status === 403,
    "Jogosultság visszavonása azonnal tiltja a letöltést",
  );
  for (const url of [
    "/kezelo.html",
    "/kezelo.js",
    "/downloads/MAISON_Admin_Windows.zip",
  ]) {
    r = await call(url);
    check(r.status === 404, "Nincs nyilvános admin vagy telepítő: " + url);
  }
  // Scrypt kompatibilitás valódi belépéssel és mentett hash ellenőrzéssel.
  const salt = crypto.randomBytes(16).toString("hex");
  const key = await promisify(crypto.scrypt)(password, salt, 64);
  await sql("UPDATE felhasznalok SET jelszo_hash=? WHERE id=?", [
    salt + ":" + key.toString("hex"),
    users[1],
  ]);
  r = await call("/api/bejelentkezes", "POST", {
    email: otherEmail,
    jelszo: password,
  });
  check(r.status === 200, "Régi scrypt fiók továbbra is be tud lépni");
  rows = await sql("SELECT jelszo_hash FROM felhasznalok WHERE id=?", [
    users[1],
  ]);
  check(
    rows[0].jelszo_hash.startsWith("$2b$12$"),
    "Sikeres régi belépés után bcrypt hash mentve",
  );
  console.log("MAISON 3.0 INTEGRÁCIÓ: " + checks + " ellenőrzés sikeres.");
}
main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    for (const id of users)
      await sql("DELETE FROM felhasznalok WHERE id=?", [id]);
    if (server) await new Promise((r) => server.close(r));
    await db.promise().end();
  });
