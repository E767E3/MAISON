require('dotenv').config();const assert=require('node:assert/strict'),crypto=require('node:crypto');
if(!/test$/i.test(process.env.DB_NAME||''))throw Error('Külön tesztadatbázis szükséges.');
const {app,db}=require('../server');let server,base,checks=0;const email=crypto.randomUUID()+'@example.test';
const check=(v,m)=>{assert.ok(v,m);console.log('OK '+(++checks)+': '+m)};
async function call(url,method='GET',body,cookie){const r=await fetch(base+url,{method,headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});return {status:r.status,json:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]}}
(async()=>{
 server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));base='http://127.0.0.1:'+server.address().port;
 try{
  const c=(await call('/api/katalogus')).json.data,p=c.csomagok.find(x=>x.ferohely>=2);
  const choose=(type,gender)=>c.tetelek.find(x=>x.tipus===type&&x.nem===gender);
  const woman={ruha_id:choose('style','no').id,ekszer_id:choose('jewel','no').id,meret:'S'},man={ruha_id:choose('style','ferfi').id,ekszer_id:choose('jewel','ferfi').id,meret:'L'};
  const body={csomag_id:p.id,erkezes:'2027-12-01',ejszakak:2,vendegszam:2,vendegek:['no','ferfi'],vendeg_ruhazat:[woman,man]};
  check((await call('/api/arak','POST',body)).status===200,'Vegyes társaság, vendégenként megfelelő kollekció elfogadva');
  check((await call('/api/arak','POST',{...body,vendeg_ruhazat:[man,man]})).status===400,'Női vendég férfiruhája tiltott');
  check((await call('/api/arak','POST',{...body,vendeg_ruhazat:[{...woman,ekszer_id:man.ekszer_id},man]})).status===400,'Női vendég férfiékszere tiltott');
  check((await call('/api/arak','POST',{...body,vendeg_ruhazat:[woman,woman]})).status===400,'Férfi vendég női ruhája és ékszere tiltott');
  check((await call('/api/arak','POST',{...body,vendeg_ruhazat:[{...woman,ruha_id:choose('style','uniszex').id},man]})).status===400,'A kért szigorú női/férfi szűrés az uniszex darabot is kizárja');
  await call('/api/regisztracio','POST',{nev:'Kollekció Teszt',email,jelszo:'MaisonTest123!'});const login=await call('/api/bejelentkezes','POST',{email,jelszo:'MaisonTest123!'});
  check((await call('/api/kosar','POST',{...body,vendeg_ruhazat:[man,man]},login.cookie)).status===400,'Nem megfelelő kollekcióval nem hozható létre kosártétel');
  const added=await call('/api/kosar','POST',body,login.cookie);check(added.status===201,'Megfelelő vendégválasztás kosárba menthető');const id=added.json.data.id;
  const before=(await call('/api/kosar/'+id,'GET',undefined,login.cookie)).json.data.valasztas;
  check((await call('/api/kosar/'+id,'PUT',{...body,vendegek:['ferfi','no']},login.cookie)).status===400,'Nemváltás ruházatcsere nélkül nem menthető');
  check(JSON.stringify((await call('/api/kosar/'+id,'GET',undefined,login.cookie)).json.data.valasztas)===JSON.stringify(before),'Hibás módosítás megőrzi a korábbi választást');
  const fixed={...body,vendegek:['ferfi','no'],vendeg_ruhazat:[man,woman]};
  check((await call('/api/kosar/'+id,'PUT',fixed,login.cookie)).status===200,'Nemváltás megfelelő ruházatcserével menthető');
  check((await call('/api/mentett-elmenyek','POST',{nev:'Kollekciós próba',valasztas:fixed},login.cookie)).status===201,'A szabály a mentett összeállításoknál is működik');
  console.log('WARDROBE: '+checks+' sikeres integrációs ellenőrzés.');
 }finally{await db.promise().query('DELETE FROM felhasznalok WHERE email=?',[email]);server.close();await db.promise().end()}
})().catch(e=>{console.error(e);process.exitCode=1});
