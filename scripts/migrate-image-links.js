require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mysql = require("mysql2");
if (process.env.DB_NAME !== "maison_projekt") {
  console.error(
    "A migráció SQL maison_projekt adatbázishoz készült. Más névnél előbb javítsd a USE sort.",
  );
  process.exit(1);
}
const db = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  port: Number(process.env.DB_PORT) || 3306,
  charset: "utf8mb4",
  multipleStatements: true,
});
db.query(
  fs.readFileSync(
    path.join(__dirname, "../database/keplinkek_migracio.sql"),
    "utf8",
  ),
  (err) => {
    if (err) {
      console.error(err.message);
      process.exitCode = 1;
    } else
      console.log(
        "Képlink-migráció kész. Saját külső képlinkek és felhasználói adatok megmaradtak.",
      );
    if (!err || !err.fatal) db.end();
  },
);
