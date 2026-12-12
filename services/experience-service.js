const query=(db,sql,params=[])=>new Promise((resolve,reject)=>db.query(sql,params,(e,r)=>e?reject(e):resolve(r)));
const error=(message,status=400)=>Object.assign(new Error(message),{status});
const sizes=['XS','S','M','L','XL','XXL'];
async function conflicts(db,item,lock=false) {
 return query(db,`SELECT f.id FROM foglalasi_tetelek f JOIN demo_rendelesek r ON r.id=f.rendeles_id
 WHERE r.allapot<>'lemondva' AND (f.ingatlan_id=? OR f.auto_id=?) AND f.erkezes<? AND f.tavozas>? LIMIT 1${lock?' FOR UPDATE':''}`,
 [item.ingatlan_id,item.auto_id,item.tavozas,item.erkezes]);
}
async function enhanceQuote(body,data,db) {
 if(body.vendeg_ruhazat!==undefined) {
  const people=body.vendeg_ruhazat;
  if(!Array.isArray(people)||people.length!==data.opciok.vendegszam||people.some(p=>!p||!Number.isInteger(Number(p.ruha_id))||Number(p.ruha_id)<1||!Number.isInteger(Number(p.ekszer_id))||Number(p.ekszer_id)<1||!sizes.includes(p.meret)))throw error('Minden vendéghez ruhát, méretet és ékszert válassz.');
  const clothes=await query(db,'SELECT id,nev,ar,nem FROM ruhak WHERE aktiv=1');
  const jewels=await query(db,'SELECT id,nev,ar,nem FROM ekszerek WHERE aktiv=1');
  const baseC=clothes.find(r=>r.id===Number(data.ruha_id)),baseJ=jewels.find(r=>r.id===Number(data.ekszer_id));
  if(!baseC||!baseJ)throw error('A csomag ruházata már nem elérhető.',409);
  let cost=0;
  data.opciok.vendeg_ruhazat=people.map((p,index)=>{
   const c=clothes.find(r=>r.id===Number(p.ruha_id)),j=jewels.find(r=>r.id===Number(p.ekszer_id));
   if(!c||!j)throw error('Egy vendég ruhája vagy ékszere már nem elérhető.',409);
   const gender=data.opciok.vendegek[index];
   if(['no','ferfi'].includes(gender)&&(c.nem!==gender||j.nem!==gender))throw error(`${index+1}. vendég: a kiválasztott nemhez tartozó ruhát és ékszert válassz.`);
   cost+=Number(c.ar)+Number(j.ar);
   return {ruha_id:c.id,ekszer_id:j.id,meret:p.meret,ruha_nev:c.nev,ekszer_nev:j.nev};
  });
  const delta=cost-Number(baseC.ar)-Number(baseJ.ar);
  data.vendeg_ruhazat_napi_kulonbozet=delta;
  data.napi_alap=Number(data.napi_alap)+delta;
  data.napi_felar=data.csomag_id?0:Math.round(data.napi_alap*.1);
  data.osszeg=(data.napi_alap+data.napi_felar)*data.ejszakak+data.utazas_dij;
 }
 if((await conflicts(db,data)).length)throw error('Az apartman vagy az autó a kiválasztott időszakban foglalt. Válassz másik időpontot vagy összeállítást.',409);
 return data;
}
async function reserveOrder(db,orderId,items) {
 // Azonos globális zársorrend minden pénztárnál; a különböző felhasználók is sorba állnak.
 for(const [table,key] of [['ingatlanok','ingatlan_id'],['autok','auto_id']]) {
  const ids=[...new Set(items.map(i=>Number(i[key])))].sort((a,b)=>a-b);
  await query(db,`SELECT id FROM ${table} WHERE id IN (${ids.map(()=>'?').join(',')}) ORDER BY id FOR UPDATE`,ids);
 }
 for(let i=0;i<items.length;i++) {
  const item=items[i];
  if((await conflicts(db,item,true)).length)throw error('Időközben lefoglalták az apartmant vagy az autót. A rendelés nem lett elmentve.',409);
  if(items.slice(0,i).some(other=>(other.ingatlan_id===item.ingatlan_id||other.auto_id===item.auto_id)&&other.erkezes<item.tavozas&&other.tavozas>item.erkezes))throw error('A kosár két tétele ugyanazt az apartmant vagy autót kéri ütköző időszakra.',409);
 }
 for(const item of items)await query(db,'INSERT INTO foglalasi_tetelek(rendeles_id,ingatlan_id,auto_id,erkezes,tavozas) VALUES(?,?,?,?,?)',[orderId,item.ingatlan_id,item.auto_id,item.erkezes,item.tavozas]);
}
module.exports={query,error,sizes,enhanceQuote,reserveOrder};
