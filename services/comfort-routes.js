const {query,error}=require('./experience-service');
// Kizárólag nyilvános kínálati és foglaltsági információkat ad vissza.
module.exports=({app,db,validDates,ok,fail,dbError})=>{
 app.post('/api/alternativak',(req,res)=>Promise.resolve().then(async()=>{
  const b=req.body||{},stay=Number(b.ingatlan_id),car=Number(b.auto_id),count=Number(b.vendegszam);
  if(!validDates(b)||![stay,car,count].every(n=>Number.isInteger(n)&&n>0)||count>30)throw error('Érvényes dátumot, vendégszámot, apartmant és autót válassz.');
  const [stays,cars]=await Promise.all([query(db,'SELECT id,nev,ar,ferohely FROM ingatlanok WHERE aktiv=1'),query(db,'SELECT id,nev,ar FROM autok WHERE aktiv=1')]);
  const selectedStay=stays.find(x=>x.id===stay),selectedCar=cars.find(x=>x.id===car);
  if(!selectedStay||!selectedCar)throw error('A kiválasztott apartman vagy autó már nem aktív.',404);
  const add=(date,n)=>{const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
  const end=add(b.erkezes,Number(b.ejszakak));
  const busy=await query(db,"SELECT f.ingatlan_id,f.auto_id FROM foglalasi_tetelek f JOIN demo_rendelesek r ON r.id=f.rendeles_id WHERE r.allapot<>'lemondva' AND f.erkezes<? AND f.tavozas>?",[end,b.erkezes]);
  const occupied=(key,id)=>busy.some(x=>x[key]===id);
  const rank=(list,selected,key)=>list.filter(x=>x.id!==selected.id&&!occupied(key,x.id)).sort((a,b)=>Math.abs(a.ar-selected.ar)-Math.abs(b.ar-selected.ar)||a.id-b.id).slice(0,3);
  const alternatives={ingatlanok:rank(stays.filter(x=>x.ferohely>=count),selectedStay,'ingatlan_id'),autok:rank(cars,selectedCar,'auto_id')};
  // Egyetlen lekérdezésből legfeljebb 30 napig keresünk közös szabad időpontot.
  const future=await query(db,"SELECT f.erkezes,f.tavozas FROM foglalasi_tetelek f JOIN demo_rendelesek r ON r.id=f.rendeles_id WHERE r.allapot<>'lemondva' AND (f.ingatlan_id=? OR f.auto_id=?) AND f.erkezes<? AND f.tavozas>?",[stay,car,add(b.erkezes,30+Number(b.ejszakak)),b.erkezes]);
  const dates=[];
  for(let offset=1;offset<=30&&dates.length<3;offset++){
   const start=add(b.erkezes,offset),finish=add(start,Number(b.ejszakak));
   if(validDates({...b,erkezes:start})&&!future.some(x=>x.erkezes<finish&&x.tavozas>start)&&selectedStay.ferohely>=count)dates.push({erkezes:start,tavozas:finish});
  }
  ok(res,{...alternatives,idopontok:dates,szabad:{ingatlan:!occupied('ingatlan_id',stay)&&selectedStay.ferohely>=count,auto:!occupied('auto_id',car)},erkezes:b.erkezes,tavozas:end});
 }).catch(e=>e.status?fail(res,e.status,e.message):dbError(res,e)));
};
