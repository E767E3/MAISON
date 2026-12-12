const {query}=require('./experience-service');
async function recordWebAudit(db,req,data){
 const match=req.originalUrl.match(/^\/api\/kezelo\/(ingatlanok|autok|ruhak|ekszerek|csomagok)(?:\/(\d+))?/);
 if(!match)return;
 const fields=Object.keys(req.body||{}).filter(k=>/^[a-z_]+$/.test(k)&&!k.includes('jelszo')).slice(0,30);
 await query(db,'INSERT INTO admin_naplo(admin_id,admin_email,muvelet,tabla,rekord_azonosito,reszletek) VALUES(?,?,?,?,?,?)',[req.felhasznalo.id,req.felhasznalo.email,req.method,match[1],Number(match[2]||data?.id)||null,'Web · mezők: '+fields.join(', ')]);
}
module.exports={recordWebAudit};
