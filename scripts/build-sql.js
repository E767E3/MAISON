const fs = require('fs');
const path = require('path');
const mysql = require('mysql2');
const data = require('./seed-data');
let sql = fs.readFileSync(path.join(__dirname,'../database/schema.sql'),'utf8');
sql += '\n-- Előre feltöltött kínálat. Újraimportálva az azonosítók nem duplázódnak.\n';
function insert(table,fields,rows){
  sql += '\nINSERT IGNORE INTO '+table+' ('+fields.join(',')+') VALUES\n';
  sql += rows.map(r=>'('+r.map(mysql.escape).join(',')+')').join(',\n')+';\n';
}
insert('kategoriak',['kod','nev','cimke','leiras','sorrend'],[
 ['essential','Essential','BUDGET, ÚJRAGONDOLVA','Az első lépés is lehet emlékezetes.',1],
 ['signature','Signature','KÖZÉPKATEGÓRIA','Amikor minden részlet rólad szól.',2],
 ['prive','Privé','A LUXUS CSÚCSA','Kivételes helyek. Különleges élmények.',3]
]);
insert('ingatlanok',['id','nev','helyszin','kategoria','ar','ferohely','leiras','kep','aktiv'],data.ingatlanok.map((r,i)=>[i+1,...r,'https://images.unsplash.com/photo-'+data.photos.ingatlanok[i]+'?auto=format&fit=crop&w=1000&q=82',1]));
for(const table of ['autok','ruhak','ekszerek'])insert(table,['id','nev','kategoria','ar','leiras','kep','aktiv'],data[table].map((r,i)=>[i+1,...r,'https://images.unsplash.com/photo-'+data.photos[table][i]+'?auto=format&fit=crop&w=1000&q=82',1]));
insert('csomagok',['id','slug','nev','kategoria','ingatlan_id','auto_id','ruha_id','ekszer_id','ar','cimke','leiras','aktiv'],data.ingatlanok.map((r,i)=>{
 const ar=r[3]+data.autok[i][2]+data.ruhak[i][2]+data.ekszerek[i][2];
 return [i+1,data.slugs[i],data.names[i],r[2],i+1,i+1,i+1,i+1,ar,['A te első MAISON-élményed','Gondosan összeválogatva','Természet és stílus','Könnyed hétvége'][i%4],r[5]+' A csomag része: '+data.autok[i][0]+', '+data.ruhak[i][0]+' és '+data.ekszerek[i][0]+'. Minden ár szemléltető, a fotók illusztrációk.',1];
}));
for(const table of ['ingatlanok','autok','ruhak','ekszerek'])sql+='\nUPDATE '+table+' SET kepek_json = JSON_ARRAY(kep) WHERE kepek_json IS NULL;\n';
sql+='\n'+fs.readFileSync(path.join(__dirname,'../database/maison_3_migracio.sql'),'utf8');
sql+='\n'+fs.readFileSync(path.join(__dirname,'../database/maison_3_2_migracio.sql'),'utf8');
fs.writeFileSync(path.join(__dirname,'../database/maison.sql'),sql,'utf8');
console.log('maison.sql elkészült: 12 csomag, 12 ingatlan, 12 autó, 24 ruhatár, 24 ékszerszett (3.2).');
