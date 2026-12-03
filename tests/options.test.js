const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const { promisify } = require("util");
const { bookingOptions, withOptions } = require("../services/booking-options");
const { passwordHash, passwordCheck } = require("../services/passwords");
const hash = promisify(passwordHash),
  check = promisify(passwordCheck);
const base = { erkezes: "2027-01-10", ejszakak: 3, vendegszam: 2 };
test("Távozás kiszámítása és reptéri díj csak egyszer", () => {
  const result = withOptions(
    { ...base, utazas: "transzfer" },
    { osszeg: 300000 },
    2,
  );
  assert.equal(result.osszeg, 325000);
  assert.equal(result.tavozas, "2027-01-13");
  assert.deepEqual(result.opciok.vendegek, ["nem_adom_meg", "nem_adom_meg"]);
});
test("Vendégszám, férőhely, távozás, nemi opció és reptéri mód ellenőrzése", () => {
  for (const body of [
    { vendegszam: 3 },
    { vendegszam: 0 },
    { vendegszam: 1.5 },
    { tavozas: "2027-01-15" },
    { vendegek: ["no"] },
    { vendegek: ["no", "hibas"] },
    { utazas: "transzfer+auto" },
    { utazas: "__proto__" },
  ])
    assert.throws(() => bookingOptions({ ...base, ...body }, 2));
});
test("Évváltáson átnyúló dátum és választható nemek", () => {
  const options = bookingOptions(
    {
      ...base,
      erkezes: "2026-12-31",
      vendegek: ["egyeb", "nem_adom_meg"],
      utazas: "repteri_auto",
    },
    4,
  );
  assert.equal(options.tavozas, "2027-01-03");
  assert.equal(options.utazas_dij, 35000);
});
test("Bcrypt hash, eltérő só, hibás jelszó és UTF-8 határ", async () => {
  const a = await hash("Jelszo123á"),
    b = await hash("Jelszo123á");
  assert.match(a, /^\$2b\$12\$/);
  assert.notEqual(a, b);
  assert.equal(await check("Jelszo123á", a), true);
  assert.equal(await check("masik", a), false);
  await assert.rejects(hash("á".repeat(37)));
  assert.equal(await check("x".repeat(73), a), false);
});
test("Régi scrypt jelszó ellenőrizhető az automatikus bcrypt átálláshoz", async () => {
  const salt = crypto.randomBytes(16).toString("hex");
  const key = await promisify(crypto.scrypt)("Regi12345", salt, 64);
  assert.equal(
    await check("Regi12345", salt + ":" + key.toString("hex")),
    true,
  );
  assert.equal(await check("hibas", salt + ":" + key.toString("hex")), false);
  assert.equal(await check("valami", "hibas-hash"), false);
});
