require('dotenv').config();
const mysql = require('mysql2');
const fs = require('fs');
const path = require('path');
if (process.env.DB_NAME !== 'maison_projekt') throw new Error('Az SQL maison_projekt adatbázishoz készült; eltérő névnél módosítsd a USE sort.');
const db = mysql.createConnection({host:process.env.DB_HOST,port:Number(process.env.DB_PORT)||3306,user:process.env.DB_USER,password:process.env.DB_PASSWORD,database:process.env.DB_NAME,multipleStatements:true,charset:'utf8mb4'});
db.query(fs.readFileSync(path.join(__dirname,'../database/maison_3_2_migracio.sql'),'utf8'),error=>{
 if(error){console.error(error.message);process.exitCode=1;}
 else console.log('MAISON 3.2 frissítés kész: kollekciók és képlinkgalériák.');
 db.end();
});
