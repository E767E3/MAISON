// Helyi, interaktív jelszócsere. A jelszó nem kerül parancssori argumentumba vagy naplóba.
require("dotenv").config();
const readline = require("readline");
const mysql = require("mysql2/promise");
const { promisify } = require("util");
const { passwordHash } = require("../services/passwords");
(async () => {
  const email = (process.argv[2] || "").trim().toLowerCase();
  if (!email) throw new Error("Használat: npm run password -- email@pelda.hu");
  if (!process.stdin.isTTY)
    throw new Error("A jelszócserét interaktív CMD/terminál ablakban indítsd.");
  const input = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  process.stdout.write("Új jelszó (gépeléskor nem látszik): ");
  input._writeToOutput = () => {};
  const password = await new Promise((resolve) => input.question("", resolve));
  input.close();
  process.stdout.write("\n");
  if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72)
    throw new Error(
      "Legalább 8 karakter és legfeljebb 72 UTF-8 bájt szükséges.",
    );
  const hash = await promisify(passwordHash)(password);
  const db = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: Number(process.env.DB_PORT) || 3306,
  });
  try {
    await db.beginTransaction();
    const [users] = await db.query(
      "SELECT id FROM felhasznalok WHERE email=? FOR UPDATE",
      [email],
    );
    if (!users.length) throw new Error("Nincs ilyen fiók.");
    await db.query("UPDATE felhasznalok SET jelszo_hash=? WHERE id=?", [
      hash,
      users[0].id,
    ]);
    await db.query("DELETE FROM munkamenetek WHERE felhasznalo_id=?", [
      users[0].id,
    ]);
    await db.commit();
    console.log("Új bcrypt jelszó beállítva. A korábbi munkamenetek lezárva.");
  } catch (e) {
    await db.rollback();
    throw e;
  } finally {
    await db.end();
  }
})().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
