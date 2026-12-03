require("dotenv").config();
const mysql = require("mysql2");
const fs = require("fs");
const path = require("path");
const db = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: Number(process.env.DB_PORT) || 3306,
  multipleStatements: true,
});
db.query(
  fs.readFileSync(
    path.join(__dirname, "../database/maison_3_migracio.sql"),
    "utf8",
  ),
  (err) => {
    if (err) {
      console.error(err.message);
      process.exitCode = 1;
    } else
      console.log("MAISON 3.0 frissítés kész. A korábbi adatok megmaradtak.");
    if (!err || !err.fatal) db.end();
  },
);
