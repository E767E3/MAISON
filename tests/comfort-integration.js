require('dotenv').config();
const assert=require('node:assert/strict'),crypto=require('node:crypto');
if(!/test$/i.test(process.env.DB_NAME||''))throw Error('Külön, test végű tesztadatbázis szükséges.');
const {app,db}=require('../server');let server,base,checks=0;
const tag=crypto.randomUUID().slice(0,8),emails=[tag+'-a@example.test',tag+'-b@example.test'];
const check=(value,message)=>{assert.ok(value,message);console.log('OK '+(++checks)+': '+message)};
async function call(url,method='GET',body,cookie){const r=await fetch(base+url,{method,headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});return {status:r.status,json:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]}}
(async()=>{
 server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));base='http://127.0.0.1:'+server.address().port;
 try{
  for(const email of emails)assert.equal((await call('/api/regisztracio','POST',{nev:'Comfort Teszt',email,jelszo:'MaisonTest123!'})).status,201);
  const a=await call('/api/bejelentkezes','POST',{email:emails[0],jelszo:'MaisonTest123!'}),b=await call('/api/bejelentkezes','POST',{email:emails[1],jelszo:'MaisonTest123!'});
  const catalog=(await call('/api/katalogus')).json.data,p=catalog.csomagok.find(x=>x.slug==='city')||catalog.csomagok[0];
  const pick=(type,gender)=>catalog.tetelek.find(x=>x.tipus===type&&x.nem===gender).id;
  const man={ruha_id:pick('style','ferfi'),ekszer_id:pick('jewel','ferfi'),meret:'L'},woman={ruha_id:pick('style','no'),ekszer_id:pick('jewel','no'),meret:'S'};
  const body={csomag_id:p.id,erkezes:'2027-10-04',ejszakak:2,vendegszam:2,vendegek:['ferfi','no'],utazas:'transzfer',jarat:'W6 1234',vendeg_ruhazat:[man,woman]};
  let r=await call('/api/kosar','POST',body,a.cookie);assert.equal(r.status,201);const id=r.json.data.id;
  check((await call('/api/kosar/'+id)).status===401,'Szerkesztéshez belépés kell');
  check((await call('/api/kosar/'+id,'GET',undefined,b.cookie)).status===404,'Más kosártételét nem lehet betölteni');
  r=await call('/api/kosar/'+id,'GET',undefined,a.cookie);check(r.json.data.valasztas.vendeg_ruhazat[1].meret==='S'&&r.json.data.valasztas.jarat==='W6 1234','A teljes vendég- és reptéri választás visszatöltődik');
  check((await call('/api/kosar/'+id,'PUT',{...body,ejszakak:3},b.cookie)).status===404,'Más kosártételét nem lehet módosítani');
  const update={...body,ejszakak:3,vendegek:['no','ferfi'],vendeg_ruhazat:[woman,man],utazas:'repteri_auto',jarat:'W6 9876',osszeg:1};r=await call('/api/kosar/'+id,'PUT',update,a.cookie);
  check(r.status===200&&r.json.data.id===id&&r.json.data.ajanlat.osszeg>1,'Ugyanaz a rekord frissül, szerveres árral');
  let cart=(await call('/api/kosar','GET',undefined,a.cookie)).json.data;
  check(cart.tetelek.length===1&&cart.tetelek[0].ajanlat.ejszakak===3,'Nincs duplikált kosártétel');
  check(cart.tetelek[0].ajanlat.opciok.vendegek[0]==='no'&&cart.tetelek[0].ajanlat.opciok.jarat==='W6 9876','Módosított személyes opciók megmaradnak');
  check((await call('/api/kosar/'+id,'PUT',{...body,vendegszam:31},a.cookie)).status===400,'Hibás módosítás tiltott');
  check((await call('/api/kosar/'+id,'GET',undefined,a.cookie)).json.data.valasztas.ejszakak===3,'Sikertelen módosítás nem írja felül a régi tételt');
  check((await call('/api/kosar/not-an-id','GET',undefined,a.cookie)).status===400,'Hibás azonosító elutasítva');
  for(const key of ['medence','terasz','garazs']){
   const list=(await call('/api/csomagok/kereses?'+key+'=1&vendegek=2')).json.data;
   check(list.length>0&&list.every(x=>Number(x[key])===1&&x.ferohely>=2),key+' szűrő adatbázisból szűr');
  }
  check((await call('/api/csomagok/kereses?medence=2')).status===400,'Hibás felszereltségszűrő tiltott');
  check((await call('/api/csomagok/kereses?vendegek=31')).status===400,'Hibás vendégszámszűrő tiltott');
  const [reservation]=await db.promise().query("INSERT INTO demo_rendelesek(felhasznalo_id,nev,email,osszeg,tetelek_json,keres_kulcs) VALUES(?,?,?,?,?,?)",[a.json.data.id,'Comfort Teszt',emails[0],1000,'[]',crypto.randomUUID()]);
  await db.promise().query('INSERT INTO foglalasi_tetelek(rendeles_id,ingatlan_id,auto_id,erkezes,tavozas) VALUES(?,?,?,?,?)',[reservation.insertId,p.ingatlan_id,p.auto_id,body.erkezes,'2027-10-07']);
  const selection={ingatlan_id:p.ingatlan_id,auto_id:p.auto_id,erkezes:body.erkezes,ejszakak:2,vendegszam:2};
  r=await call('/api/alternativak','POST',selection);const data=r.json.data;
  check(r.status===200&&!data.szabad.ingatlan&&!data.szabad.auto,'A szerver jelzi a foglalt választást');
  check(data.ingatlanok.length>0&&data.ingatlanok.every(x=>x.id!==p.ingatlan_id&&x.ferohely>=2)&&data.autok.every(x=>x.id!==p.auto_id),'Szabad, elég nagy alternatív tételeket kínál');
  check(data.idopontok.length===3&&data.idopontok.every(x=>x.erkezes>='2027-10-07'),'Másik közös szabad időpontot kínál');
  check(!JSON.stringify(data).includes(emails[0])&&!JSON.stringify(data).includes('rendeles_id'),'A nyilvános alternatívák nem adnak ügyféladatot');
  check((await call('/api/alternativak','POST',{...selection,ejszakak:20})).status===400,'Hibás alternatívakeresés tiltott');
  check((await call('/api/kosar/'+id,'PUT',update,a.cookie)).status===409,'Foglalt időszakra módosítás tiltott');
  check((await call('/api/kosar/'+id,'GET',undefined,a.cookie)).json.data.valasztas.jarat==='W6 9876','Ütközés után is megmarad a régi választás');
  await db.promise().query('UPDATE felhasznalok SET szerep=\'admin\' WHERE id=?',[a.json.data.id]);
  const stay=(await call('/api/ingatlanok')).json.data.find(x=>x.id===p.ingatlan_id),old=Number(stay.medence);
  try{
   check((await call('/api/kezelo/ingatlanok/'+stay.id,'PATCH',{medence:old?0:1},a.cookie)).status===200,'Admin API-val szerkeszthető a felszereltség');
   check((await call('/api/kezelo/ingatlanok/'+stay.id,'PATCH',{terasz:2},a.cookie)).status===400,'Hibás admin-felszereltség elutasítva');
  }finally{await db.promise().query('UPDATE ingatlanok SET medence=? WHERE id=?',[old,stay.id])}
  console.log('COMFORT: '+checks+' sikeres integrációs ellenőrzés.');
 }finally{
  await db.promise().query('DELETE FROM admin_naplo WHERE admin_email IN (?,?)',emails);
  await db.promise().query('DELETE FROM felhasznalok WHERE email IN (?,?)',emails);server.close();await db.promise().end();
 }
})().catch(e=>{console.error(e);process.exitCode=1});
