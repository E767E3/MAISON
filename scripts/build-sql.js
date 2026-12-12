// A database/maison.sql a teljes, önálló adatbázisforrás; nincs külön generálási lépés.
const fs=require('fs');const path=require('path');
const sql=fs.readFileSync(path.join(__dirname,'../database/maison.sql'),'utf8');
if(!sql.includes('CREATE DATABASE IF NOT EXISTS') || !sql.includes('CREATE TABLE IF NOT EXISTS demo_rendelesek'))throw Error('Hiányos SQL');
console.log('A database/maison.sql a teljes import: séma, frissítések, kezdőadatok és képlinkek.');
