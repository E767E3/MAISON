require("dotenv").config();
const mysql = require("mysql2");
const fs = require("fs");
const path = require("path");
if (process.env.DB_NAME !== "maison_projekt") {
  console.error(
    "Az import SQL maison_projekt adatbázist hoz létre. Más névnél módosítsd az SQL CREATE DATABASE és USE sorait is.",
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
  fs.readFileSync(path.join(__dirname, "../database/maison.sql"), "utf8"),
  (err) => {
    if (err) {
      console.error("Importhiba:", err.message);
      process.exitCode = 1;
    } else
      console.log(
        "Sikeres import: maison_projekt. A korábbi rekordokat nem töröltük.",
      );
    if (!err || !err.fatal) db.end();
  },
);
