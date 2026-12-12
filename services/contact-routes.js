function attachContactRoutes(app,db,{requireAdmin,ok,fail,dbError}) {
  const attempts = new Map();
  app.post('/api/kapcsolat', (req,res) => {
    const body=req.body||{};
    const text=key=>typeof body[key]==='string'?body[key].trim():'';
    const nev=text('nev'),email=text('email').toLowerCase(),targy=text('targy'),uzenet=text('uzenet');
    if (nev.length<2 || nev.length>80 || email.length>150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || targy.length<3 || targy.length>120 || uzenet.length<10 || uzenet.length>4000 || body.hozzajarulas!==true)
      return fail(res,400,'Ellenőrizd a nevet, e-mail-címet, tárgyat, a 10–4000 karakteres üzenetet és a hozzájárulást.');
    if (text('website')) return fail(res,400,'Az üzenet nem küldhető el.');
    const now=Date.now();
    for(const [key,value] of attempts) if(value.until<=now) attempts.delete(key);
    const key=req.ip; const state=attempts.get(key)||{count:0,until:now+10*60*1000};
    if(state.count>=5 || (!attempts.has(key)&&attempts.size>=1000)) {
      res.set('Retry-After',String(Math.max(1,Math.ceil((state.until-now)/1000))));
      return fail(res,429,'Túl sok üzenetet küldtél. Próbáld újra később.');
    }
    state.count++;attempts.set(key,state);
    db.query('INSERT INTO kapcsolat_uzenetek (nev,email,targy,uzenet,felhasznalo_id) VALUES (?,?,?,?,?)',[nev,email,targy,uzenet,req.felhasznalo?.id||null],(error,result)=>{
      if(error)return dbError(res,error);
      ok(res,{id:result.insertId},201);
    });
  });
  // A webes API is védett; a WPF közvetlen MySql.Data kapcsolattal olvassa ugyanezt.
  app.get('/api/admin/kapcsolat',requireAdmin,(req,res)=>{
    db.query('SELECT id,nev,email,targy,uzenet,letrehozva FROM kapcsolat_uzenetek ORDER BY id DESC LIMIT 200',(error,rows)=>{
      if(error)return dbError(res,error);ok(res,rows);
    });
  });
}
module.exports={attachContactRoutes};
