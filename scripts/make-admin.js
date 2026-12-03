require("dotenv").config();
const mysql = require("mysql2");
const email = (process.argv[2] || "").trim().toLowerCase();
if (!email) {
  console.error("Használat: npm run admin -- sajat@email.hu");
  process.exit(1);
}
const db = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: Number(process.env.DB_PORT) || 3306,
});
db.query(
  "UPDATE felhasznalok SET szerep='admin' WHERE email=?",
  [email],
  (err, result) => {
    if (err) {
      console.error(err.message);
      process.exitCode = 1;
    } else if (!result.affectedRows) {
      console.error("Nincs ilyen felhasználó. Előbb regisztrálj az oldalon.");
      process.exitCode = 1;
    } else console.log("Admin jogosultság beállítva.");
    if (!err || !err.fatal) db.end();
  },
);
