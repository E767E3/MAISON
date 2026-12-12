require('dotenv').config();
const mysql = require('mysql2');
const {createExporter} = require('../services/sql-export');
const pool=mysql.createPool({host:process.env.DB_HOST||'127.0.0.1',port:Number(process.env.DB_PORT)||3306,user:process.env.DB_USER||'root',password:process.env.DB_PASSWORD||'',database:process.env.DB_NAME||'maison_projekt',charset:'utf8mb4',dateStrings:true});
createExporter(pool,{includeAccounts:process.env.SQL_EXPORT_ACCOUNTS!=='false'})()
 .then(()=>console.log('Kész: database/maison.sql. Fiókok: '+(process.env.SQL_EXPORT_ACCOUNTS==='false'?'kihagyva':'jelszóhashsel mentve')+'.'))
 .catch(error=>{console.error('Exporthiba:',error.code||error.message);process.exitCode=1;})
 .finally(()=>pool.end());
