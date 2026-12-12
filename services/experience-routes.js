const {query,error}=require('./experience-service');
module.exports=({app,db,calculate,validDates,requireUser,ok,fail,dbError,passwordHash,passwordCheck})=>{
 const handle=fn=>(req,res)=>Promise.resolve(fn(req,res)).catch(e=>e.status?fail(res,e.status,e.message):dbError(res,e));
 const quote=body=>new Promise((resolve,reject)=>calculate(body,(e,r)=>e?reject(e):resolve(r)));
 app.get('/api/elerheto',handle(async(req,res)=>{
  if(!validDates(req.query))throw error('Érvényes érkezést és 1–14 éjszakát válassz.');
  const end=new Date(req.query.erkezes+'T12:00:00Z');end.setUTCDate(end.getUTCDate()+Number(req.query.ejszakak));
  const result={};
  for(const [table,column] of [['ingatlanok','ingatlan_id'],['autok','auto_id']])result[table]=(await query(db,`SELECT t.id FROM ${table} t WHERE t.aktiv=1 AND NOT EXISTS (SELECT 1 FROM foglalasi_tetelek f JOIN demo_rendelesek r ON r.id=f.rendeles_id WHERE r.allapot<>'lemondva' AND f.${column}=t.id AND f.erkezes<? AND f.tavozas>?)`,[end.toISOString().slice(0,10),req.query.erkezes])).map(r=>r.id);
  ok(res,result);
 }));
 app.get('/api/foglaltsag',handle(async(req,res)=>{
  const type=req.query.tipus,id=Number(req.query.id),month=req.query.honap;
  if(!['stay','car'].includes(type)||!Number.isInteger(id)||id<1||!/^\d{4}-(0[1-9]|1[0-2])$/.test(month||'')||Number(month.slice(0,4))<2020||Number(month.slice(0,4))>2100)throw error('Érvényes tételt és hónapot válassz.');
  const start=month+'-01',end=new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5,7)),1)).toISOString().slice(0,10);
  const rows=await query(db,`SELECT f.erkezes,f.tavozas FROM foglalasi_tetelek f JOIN demo_rendelesek r ON r.id=f.rendeles_id WHERE r.allapot<>'lemondva' AND f.${type==='stay'?'ingatlan_id':'auto_id'}=? AND f.erkezes<? AND f.tavozas>? ORDER BY f.erkezes`,[id,end,start]);
  ok(res,rows); // Nincsenek ügyféladatok, rendelési azonosítók a nyilvános naptárban.
 }));
 app.get('/api/kovetett-rendelesek',requireUser,handle(async(req,res)=>ok(res,await query(db,'SELECT id,osszeg,tetelek_json,allapot,letrehozva FROM demo_rendelesek WHERE felhasznalo_id=? ORDER BY id DESC',[req.felhasznalo.id]))));
 app.post('/api/rendelesek/:id/lemondas',requireUser,handle(async(req,res)=>{
  const result=await query(db,"UPDATE demo_rendelesek SET allapot='lemondva',allapot_datum=UTC_TIMESTAMP() WHERE id=? AND felhasznalo_id=? AND allapot<>'lemondva'",[req.params.id,req.felhasznalo.id]);
  if(!result.affectedRows)throw error('Nincs ilyen lemondható rendelés.',404);ok(res,null);
 }));
 app.get('/api/mentett-elmenyek',requireUser,handle(async(req,res)=>ok(res,await query(db,'SELECT id,nev,valasztas_json,letrehozva FROM mentett_elmenyek WHERE felhasznalo_id=? ORDER BY id DESC',[req.felhasznalo.id]))));
 app.post('/api/mentett-elmenyek',requireUser,handle(async(req,res)=>{
  const name=typeof req.body.nev==='string'?req.body.nev.trim():'';
  if(name.length<2||name.length>80)throw error('A mentés neve 2–80 karakter legyen.');
  const selection=req.body.valasztas;if(!selection||typeof selection!=='object')throw error('Hiányzó összeállítás.');
  const data=await quote(selection);
  const clean={ingatlan_id:data.ingatlan_id,auto_id:data.auto_id,ruha_id:data.ruha_id,ekszer_id:data.ekszer_id,erkezes:data.erkezes,ejszakak:data.ejszakak,...data.opciok};
  const conn=await db.promise().getConnection();
  try{
   await conn.beginTransaction();await conn.query('SELECT id FROM felhasznalok WHERE id=? FOR UPDATE',[req.felhasznalo.id]);
   const [[count]]=await conn.query('SELECT COUNT(*) AS n FROM mentett_elmenyek WHERE felhasznalo_id=?',[req.felhasznalo.id]);
   if(count.n>=20)throw error('Legfeljebb 20 saját összeállítást menthetsz.');
   const [r]=await conn.query('INSERT INTO mentett_elmenyek(felhasznalo_id,nev,valasztas_json) VALUES(?,?,?)',[req.felhasznalo.id,name,JSON.stringify(clean)]);await conn.commit();ok(res,{id:r.insertId},201);
  }catch(e){await conn.rollback();throw e}finally{conn.release()}
 }));
 app.delete('/api/mentett-elmenyek/:id',requireUser,handle(async(req,res)=>{
  const r=await query(db,'DELETE FROM mentett_elmenyek WHERE id=? AND felhasznalo_id=?',[req.params.id,req.felhasznalo.id]);if(!r.affectedRows)throw error('Nincs ilyen mentett összeállítás.',404);ok(res,null);
 }));
 app.get('/api/uzeneteim',requireUser,handle(async(req,res)=>ok(res,await query(db,'SELECT id,targy,uzenet,valasz,valasz_datum,letrehozva FROM kapcsolat_uzenetek WHERE felhasznalo_id=? ORDER BY id DESC LIMIT 200',[req.felhasznalo.id]))));
 app.post('/api/profil',requireUser,handle(async(req,res)=>{
  const name=typeof req.body.nev==='string'?req.body.nev.trim():'';
  if(name.length<2||name.length>80)throw error('A név 2–80 karakter lehet.');
  const change=req.body.uj_jelszo!==undefined&&req.body.uj_jelszo!=='';
  const conn=await db.promise().getConnection();
  try{
   await conn.beginTransaction();const [[user]]=await conn.query('SELECT jelszo_hash FROM felhasznalok WHERE id=? FOR UPDATE',[req.felhasznalo.id]);
   if(change){
    if(typeof req.body.jelenlegi_jelszo!=='string')throw error('Add meg a jelenlegi jelszavad.');
    if(typeof req.body.uj_jelszo!=='string'||req.body.uj_jelszo.length<8||Buffer.byteLength(req.body.uj_jelszo,'utf8')>72||req.body.uj_jelszo!==req.body.uj_jelszo_ujra)throw error('Az új jelszó legalább 8 karakter, legfeljebb 72 UTF-8-bájt legyen, és egyezzen a megerősítéssel.');
    const valid=await new Promise((resolve,reject)=>passwordCheck(req.body.jelenlegi_jelszo||'',user.jelszo_hash,(e,r)=>e?reject(e):resolve(r)));
    if(!valid)throw error('A jelenlegi jelszó nem megfelelő.',403);
    const hash=await new Promise((resolve,reject)=>passwordHash(req.body.uj_jelszo,(e,r)=>e?reject(e):resolve(r)));
    await conn.query('UPDATE felhasznalok SET nev=?,jelszo_hash=? WHERE id=?',[name,hash,req.felhasznalo.id]);
    await conn.query('DELETE FROM munkamenetek WHERE felhasznalo_id=? AND token_hash<>?',[req.felhasznalo.id,req.tokenHash]);
   }else await conn.query('UPDATE felhasznalok SET nev=? WHERE id=?',[name,req.felhasznalo.id]);
   await conn.commit();ok(res,{nev:name});
  }catch(e){await conn.rollback();throw e}finally{conn.release()}
 }));
};
