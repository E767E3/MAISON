const {query,error}=require('./experience-service');
const crypto=require('node:crypto');
const path=require('node:path');
module.exports=({app,db,requireUser,ok,fail,dbError,packageSql,activePackage})=>{
 const handle=fn=>(req,res)=>Promise.resolve(fn(req,res)).catch(e=>e.status?fail(res,e.status,e.message):dbError(res,e));
 async function notifications(userId){
  const [orders,messages,read]=await Promise.all([
   query(db,'SELECT id,allapot,COALESCE(allapot_datum,letrehozva) AS datum FROM demo_rendelesek WHERE felhasznalo_id=? ORDER BY datum DESC LIMIT 50',[userId]),
   query(db,'SELECT id,targy,valasz,valasz_datum AS datum FROM kapcsolat_uzenetek WHERE felhasznalo_id=? AND valasz IS NOT NULL ORDER BY valasz_datum DESC LIMIT 50',[userId]),
   query(db,'SELECT esemeny_kulcs FROM ertesites_olvasas WHERE felhasznalo_id=?',[userId])
  ]);
  const seen=new Set(read.map(r=>r.esemeny_kulcs));
  const rows=[...orders.map(r=>({kulcs:`order:${r.id}:${r.allapot}`,tipus:'rendeles',azonosito:r.id,allapot:r.allapot,datum:r.datum,link:'fiok.html#my-orders'})),...messages.map(m=>({kulcs:`message:${m.id}:${crypto.createHash('sha256').update(m.valasz).digest('hex').slice(0,24)}`,tipus:'valasz',azonosito:m.id,targy:m.targy,datum:m.datum,link:'fiok.html#personal-messages'}))].sort((a,b)=>String(b.datum).localeCompare(String(a.datum))).slice(0,50);
  return rows.map(r=>({...r,olvasott:seen.has(r.kulcs)}));
 }
 app.get('/api/ertesitesek',requireUser,handle(async(req,res)=>{const items=await notifications(req.felhasznalo.id);ok(res,{tetelek:items,olvasatlan:items.filter(i=>!i.olvasott).length})}));
 app.post('/api/ertesitesek/olvasas',requireUser,handle(async(req,res)=>{
  const rows=await notifications(req.felhasznalo.id);let keys;
  if(req.body.osszes===true)keys=rows.map(r=>r.kulcs);
  else{if(typeof req.body.kulcs!=='string'||!rows.some(r=>r.kulcs===req.body.kulcs))throw error('Az értesítés nem található.',404);keys=[req.body.kulcs]}
  for(const key of keys)await query(db,'INSERT IGNORE INTO ertesites_olvasas(felhasznalo_id,esemeny_kulcs) VALUES(?,?)',[req.felhasznalo.id,key]);ok(res,null);
 }));
 app.get('/api/ajanlo',handle(async(req,res)=>{
  const {alkalom,hangulat}=req.query;const count=Number(req.query.vendegszam),budget=Number(req.query.keret);
  if(!['pihenes','unnep','varos'].includes(alkalom)||!['nyugalom','lendulet','elegancia'].includes(hangulat)||!Number.isInteger(count)||count<1||count>30||!Number.isInteger(budget)||budget<1||budget>10000000)throw error('Válassz alkalmat, hangulatot, vendégszámot és napi alapkeretet.');
  const rows=await query(db,packageSql+' WHERE '+activePackage+' AND i.ferohely>=? AND c.ar<=?',[count,budget]);
  const ranked=rows.map(p=>{
   let score=0;const reasons=['ferohely','keret'];
   const city=p.helyszin==='BUDAPEST';
   if((alkalom==='varos'&&city)||(alkalom==='pihenes'&&!city)){score+=4;reasons.push(city?'varosi':'pihenes')}
   if(alkalom==='unnep'&&p.kategoria!=='essential'){score+=3;reasons.push('alkalom')}
   if(hangulat==='nyugalom'&&!city){score+=3;if(!reasons.includes('pihenes'))reasons.push('pihenes')}
   if(hangulat==='elegancia'&&p.kategoria==='prive'){score+=3;reasons.push('elegancia')}
   if(hangulat==='lendulet'&&city){score+=3;reasons.push('lendulet')}
   return {id:p.id,slug:p.slug,pontszam:score,indokok:reasons};
  }).sort((a,b)=>b.pontszam-a.pontszam||a.id-b.id).slice(0,3);
  ok(res,ranked);
 }));
 app.get('/api/rendelesek/:id/pdf',requireUser,handle(async(req,res)=>{
  if(!/^\d+$/.test(req.params.id))throw error('Érvénytelen rendelésazonosító.');
  const rows=await query(db,'SELECT id,nev,email,osszeg,tetelek_json,allapot,letrehozva FROM demo_rendelesek WHERE id=? AND felhasznalo_id=?',[req.params.id,req.felhasznalo.id]);
  if(!rows.length)throw error('A rendelés nem található.',404);
  const order=rows[0];const items=typeof order.tetelek_json==='string'?JSON.parse(order.tetelek_json):order.tetelek_json;
  const en=req.query.lang==='en';
  const PDFDocument=require('pdfkit');const chunks=[];
  const doc=new PDFDocument({size:'A4',margin:48,bufferPages:true,info:{Title:`MAISON ${en?'order confirmation':'rendelési összesítő'} #${order.id}`,Author:'MAISON'}});
  const complete=new Promise((resolve,reject)=>{doc.on('data',c=>chunks.push(c));doc.on('end',()=>resolve(Buffer.concat(chunks)));doc.on('error',reject)});
  doc.registerFont('Regular',path.join(__dirname,'../assets/fonts/Lato-Regular.ttf'));doc.registerFont('Bold',path.join(__dirname,'../assets/fonts/Lato-Bold.ttf'));doc.font('Regular');
  const money=n=>new Intl.NumberFormat(en?'en-GB':'hu-HU',{style:'currency',currency:'HUF',maximumFractionDigits:0}).format(n);
  const states=en?{beerkezett:'Received',egyeztetes:'Under review',jovahagyva:'Approved',lemondva:'Cancelled'}:{beerkezett:'Beérkezett',egyeztetes:'Egyeztetés alatt',jovahagyva:'Jóváhagyva',lemondva:'Lemondva'};
  function ensure(height=80){if(doc.y+height>doc.page.height-72)doc.addPage()}
  function text(value,size=10,color='#34483c'){ensure(35);doc.font('Regular').fontSize(size).fillColor(color).text(String(value),{width:499,lineGap:4});doc.moveDown(.4)}
  doc.rect(0,0,doc.page.width,128).fill('#14291f');doc.font('Bold').fontSize(30).fillColor('#f3e7d2').text('M A I S O N',48,35);doc.font('Regular').fontSize(10).text('CURATED LIVING',50,80);
  doc.x=48;doc.y=154;text(en?'PERSONAL EXPERIENCE · ORDER SUMMARY':'SZEMÉLYES ÉLMÉNY · RENDELÉSI ÖSSZESÍTŐ',10,'#8a6c3e');doc.font('Bold').fontSize(24).fillColor('#253b31').text((en?'Order #':'Rendelés #')+order.id);doc.moveDown();
  text(order.nev+' · '+order.email);text((en?'Created: ':'Létrehozva: ')+order.letrehozva);text((en?'Current status: ':'Aktuális állapot: ')+(states[order.allapot]||order.allapot));
  for(const [index,item] of items.entries()){
   ensure(180);doc.moveDown();doc.strokeColor('#d9cdb9').moveTo(48,doc.y).lineTo(547,doc.y).stroke();doc.moveDown();doc.font('Bold').fontSize(15).fillColor('#253b31').text(`${index+1}. ${item.nev}`);doc.moveDown(.5);
   text(`${item.erkezes} — ${item.tavozas} · ${item.ejszakak} ${en?'nights':'éjszaka'} · ${item.opciok?.vendegszam||1} ${en?'guests':'vendég'}`);
   text((item.tetelek||[]).join(' · '));
   for(const [i,w] of (item.opciok?.vendeg_ruhazat||[]).entries())text(`${i+1}. ${en?'guest':'vendég'}: ${w.ruha_nev} · ${w.meret} · ${w.ekszer_nev}`);
   text((en?'Daily base: ':'Napi alap: ')+money(item.napi_alap));text((en?'Customisation / night: ':'Személyre szabás / éj: ')+money(item.napi_felar));text((en?'Airport service (once): ':'Reptéri szolgáltatás (egyszeri): ')+money(item.utazas_dij||0));text((en?'Item total: ':'Tétel összesen: ')+money(item.osszeg),13);
  }
  ensure(150);doc.moveDown();doc.font('Bold').fontSize(20).fillColor('#253b31').text((en?'Total: ':'Összesen: ')+money(order.osszeg));doc.moveDown();text(en?'LOCAL DEMO · No money has been charged. This document is not an invoice or a real service contract.':'HELYI DEMÓ · Pénzlevonás nem történt. Ez a dokumentum nem számla és nem valódi szolgáltatási szerződés.',10,'#79603d');
  const range=doc.bufferedPageRange();for(let i=0;i<range.count;i++){doc.switchToPage(i);const bottom=doc.page.margins.bottom;doc.page.margins.bottom=0;doc.font('Regular').fontSize(8).fillColor('#7c8076').text(`MAISON · #${order.id} · ${i+1}/${range.count}`,48,doc.page.height-35,{lineBreak:false,width:499,align:'center'});doc.page.margins.bottom=bottom;}
  doc.end();const bytes=await complete;res.set('Content-Type','application/pdf');res.set('Content-Disposition',`attachment; filename="MAISON_${order.id}.pdf"`);res.send(bytes);
 }));
};
