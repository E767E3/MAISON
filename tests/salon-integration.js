require('dotenv').config();
const assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs');
if(!/test$/i.test(process.env.DB_NAME||''))throw Error('Külön, test végű tesztadatbázis szükséges.');
const {app,db}=require('../server');let server,base,checks=0;const tag=crypto.randomUUID().slice(0,8),emailA=tag+'-a@example.test',emailB=tag+'-b@example.test';
const check=(v,m)=>{assert.ok(v,m);console.log('OK '+(++checks)+': '+m)};
async function call(url,method='GET',body,cookie){const r=await fetch(base+url,{method,headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});return {status:r.status,json:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]}}
(async()=>{
 server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));base='http://127.0.0.1:'+server.address().port;
 try{
  for(const email of [emailA,emailB])assert.equal((await call('/api/regisztracio','POST',{nev:'Őri Űrös',email,jelszo:'MaisonTest123!'})).status,201);
  const a=await call('/api/bejelentkezes','POST',{email:emailA,jelszo:'MaisonTest123!'}),b=await call('/api/bejelentkezes','POST',{email:emailB,jelszo:'MaisonTest123!'});const uid=a.json.data.id;
  check((await call('/api/ertesitesek')).status===401,'Értesítésekhez belépés kell');
  check((await call('/api/ertesitesek','GET',undefined,a.cookie)).json.data.olvasatlan===0,'Új fiókban nincs értesítés');
  const quote={nev:'MAISON Teszt Élmény',erkezes:'2027-02-01',tavozas:'2027-02-03',ejszakak:2,napi_alap:150000,napi_felar:0,utazas_dij:25000,osszeg:325000,tetelek:['Panorámás lakás','Sportautó','Ruházat','Ékszer'],opciok:{vendegszam:2,vendeg_ruhazat:[{ruha_nev:'Őszi öltöny',ekszer_nev:'Arany ékszer',meret:'L'},{ruha_nev:'Ünnepi ruha',ekszer_nev:'Gyöngy',meret:'S'}]}};
  const [insert]=await db.promise().query("INSERT INTO demo_rendelesek(felhasznalo_id,nev,email,osszeg,tetelek_json,keres_kulcs) VALUES(?,?,?,?,?,?)",[uid,'Őri Űrös',emailA,325000,JSON.stringify([quote]),crypto.randomUUID()]);const order=insert.insertId;
  let list=(await call('/api/ertesitesek','GET',undefined,a.cookie)).json.data;check(list.olvasatlan===1&&list.tetelek[0].azonosito===order,'Rendelésből személyes értesítés készül');
  check((await call('/api/ertesitesek','GET',undefined,b.cookie)).json.data.olvasatlan===0,'Másik fiók nem kapja meg az értesítést');
  check((await call('/api/ertesitesek/olvasas','POST',{kulcs:list.tetelek[0].kulcs},b.cookie)).status===404,'Más értesítését nem lehet olvasottnak jelölni');
  await call('/api/ertesitesek/olvasas','POST',{kulcs:list.tetelek[0].kulcs},a.cookie);
  check((await call('/api/ertesitesek','GET',undefined,a.cookie)).json.data.olvasatlan===0,'Olvasottság elmentve');
  await db.promise().query("UPDATE demo_rendelesek SET allapot='jovahagyva',allapot_datum=UTC_TIMESTAMP() WHERE id=?",[order]);
  check((await call('/api/ertesitesek','GET',undefined,a.cookie)).json.data.olvasatlan===1,'Új rendelési állapot új olvasatlan esemény');
  await db.promise().query("INSERT INTO kapcsolat_uzenetek(nev,email,targy,uzenet,felhasznalo_id,valasz,valasz_datum) VALUES(?,?,?,?,?,?,UTC_TIMESTAMP())",['Őri Űrös',emailA,'Választeszt','Egy hosszabb tesztüzenet.',uid,'Adminisztrátori válasz.']);
  list=(await call('/api/ertesitesek','GET',undefined,a.cookie)).json.data;check(list.olvasatlan===2&&list.tetelek.some(n=>n.tipus==='valasz'),'Adminválaszról értesítés');
  await call('/api/ertesitesek/olvasas','POST',{osszes:true},a.cookie);check((await call('/api/ertesitesek','GET',undefined,a.cookie)).json.data.olvasatlan===0,'Mind olvasott művelet');
  let pdf=await fetch(base+'/api/rendelesek/'+order+'/pdf',{headers:{Cookie:a.cookie}});const bytes=Buffer.from(await pdf.arrayBuffer());check(pdf.status===200&&pdf.headers.get('content-type').includes('application/pdf')&&bytes.subarray(0,4).toString()==='%PDF','Valódi PDF saját rendelésből');
  const destination=process.env.MAISON_PDF_TEST_OUTPUT;if(destination)fs.writeFileSync(destination,bytes);
  pdf=await fetch(base+'/api/rendelesek/'+order+'/pdf?lang=en',{headers:{Cookie:a.cookie}});const en=Buffer.from(await pdf.arrayBuffer());check(pdf.status===200&&en.length>10000,'Angol PDF beágyazott betűkkel');if(destination)fs.writeFileSync(destination.replace('.pdf','-en.pdf'),en);
  check((await fetch(base+'/api/rendelesek/'+order+'/pdf',{headers:{Cookie:b.cookie}})).status===404,'Idegen rendelés PDF-je tiltott');
  check((await fetch(base+'/api/rendelesek/'+order+'/pdf')).status===401,'PDF nem nyilvános');
  const catalog=(await call('/api/katalogus')).json.data;
  const recommendations=await call('/api/ajanlo?alkalom=pihenes&hangulat=nyugalom&vendegszam=2&keret=350000');check(recommendations.status===200&&recommendations.json.data.length>0&&recommendations.json.data.length<=3,'Legfeljebb három személyes ajánlat');
  check(recommendations.json.data.every(row=>{const p=catalog.csomagok.find(p=>p.id===row.id);return p.ar<=350000&&p.ferohely>=2}),'Keret és férőhely szigorúan teljesül');
  check((await call('/api/ajanlo?alkalom=pihenes&hangulat=nyugalom&vendegszam=2&keret=1')).json.data.length===0,'Keret felett nincs ajánlat');
  check((await call('/api/ajanlo?alkalom=hibas&hangulat=nyugalom&vendegszam=2&keret=350000')).status===400,'Hibás ajánlóparaméter tiltott');
  await db.promise().query("UPDATE felhasznalok SET szerep='admin' WHERE id=?",[uid]);
  const body={nev:'Audit Teszt',kategoria:'essential',ar:12345,leiras:'Magyar tesztleírás.',leiras_en:'English test description.',kep:'https://images.example.test/photo.jpg',kepek:[],aktiv:1,nem:'uniszex'};
  const created=await call('/api/kezelo/ekszerek','POST',body,a.cookie);check(created.status===201,'Webes adminművelet sikeres');const id=created.json.data.id;
  await call('/api/kezelo/ekszerek/'+id,'PATCH',{ar:23456},a.cookie);
  const [audit]=await db.promise().query('SELECT * FROM admin_naplo WHERE admin_email=? ORDER BY id',[emailA]);check(audit.length===2&&audit[1].reszletek.includes('ar')&&audit[1].rekord_azonosito===id,'Naplóban admin, mező és rekordazonosító');
  check(!JSON.stringify(audit).includes('MaisonTest123!')&&!JSON.stringify(audit).includes('jelszo_hash'),'Naplóban nincs jelszó vagy hash');
  const details=(await call('/api/ekszerek')).json.data.find(x=>x.id===id);check(details.leiras_en==='English test description.','Új tétel angol leírása tárolható');
  await call('/api/kezelo/ekszerek/'+id,'DELETE',undefined,a.cookie);
  if(destination){
   const longItems=Array.from({length:8},(_,i)=>({...quote,nev:'Hosszú, több vendéges élménycsomag '+(i+1),opciok:{vendegszam:6,vendeg_ruhazat:Array.from({length:6},()=>({ruha_nev:'Őszi öltöny és ünnepi kiegészítők',ekszer_nev:'Gyöngy és arany ékszer',meret:'L'}))}}));
   await db.promise().query('UPDATE demo_rendelesek SET tetelek_json=? WHERE id=?',[JSON.stringify(longItems),order]);
   const long=await fetch(base+'/api/rendelesek/'+order+'/pdf',{headers:{Cookie:a.cookie}});assert.equal(long.status,200);fs.writeFileSync(destination.replace('.pdf','-long.pdf'),Buffer.from(await long.arrayBuffer()));
  }
  console.log('SALON: '+checks+' új integrációs ellenőrzés sikeres.');
 }finally{
  await db.promise().query('DELETE FROM kapcsolat_uzenetek WHERE felhasznalo_id IN (SELECT id FROM felhasznalok WHERE email IN (?,?))',[emailA,emailB]);await db.promise().query('DELETE FROM felhasznalok WHERE email IN (?,?)',[emailA,emailB]);await db.promise().query('DELETE FROM admin_naplo WHERE admin_email=?',[emailA]);server.close();await db.promise().end();
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
