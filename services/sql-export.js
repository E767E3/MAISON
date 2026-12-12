const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const mysql = require('mysql2');
const schema = require('./sql-schema');
const tables = ['kategoriak','ingatlanok','autok','ruhak','ekszerek','csomagok'];
const defaultFile = path.join(__dirname, '../database/maison.sql');
// Olvasható SQL: a képek továbbra is szó szerinti internetes linkek.
function literal(value) {
  if (value == null) return 'NULL';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw Error('Nem exportálható szám.');
    return String(value);
  }
  if (typeof value === 'object') return mysql.escape(JSON.stringify(value));
  return mysql.escape(String(value));
}
function insert(table, rows, columns) {
  if (!rows.length) return '';
  if (!/^[a-z_]+$/.test(table) || columns.some(c => !/^[a-z_]+$/.test(c))) throw Error('Hibás exportmező.');
  const updates = columns.filter(c => !['id','kod','email'].includes(c));
  return rows.map(row => `INSERT INTO \`${table}\` (${columns.map(c=>'`'+c+'`').join(',')}) VALUES (${columns.map(c=>literal(row[c])).join(',')}) ON DUPLICATE KEY UPDATE ${updates.map(c=>'`'+c+'`=VALUES(`'+c+'`)').join(',')};`).join('\n') + '\n';
}
async function buildSnapshot(pool, includeAccounts = true) {
  const connection = await pool.promise().getConnection();
  try {
    await connection.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ');
    await connection.query('START TRANSACTION WITH CONSISTENT SNAPSHOT');
    let sql = '-- MAISON 3.4 – automatikus, újraimportálható projektpillanatkép.\n' +
      '-- Katalógus és opcionálisan fiókok; nincs munkamenet, üzenet vagy rendelési személyes adat.\n' +
      '-- Fiókoknál csak jelszóhash szerepel. Valódi fiókokkal ezt ne publikáld nyilvános GitHubon.\n' +
      schema + "\nSET @maison_saved_sql_mode=@@SESSION.sql_mode;\nSET SESSION sql_mode=REPLACE(@@SESSION.sql_mode,'NO_BACKSLASH_ESCAPES','');\nSTART TRANSACTION;\n";
    for (const table of tables) {
      const [rows] = await connection.query('SELECT * FROM `' + table + '` ORDER BY `' + (table==='kategoriak'?'kod':'id') + '`');
      sql += insert(table, rows, rows.length ? Object.keys(rows[0]) : []);
    }
    if (includeAccounts) {
      // E-mail szerint áll helyre; az új gép eltérő felhasználóazonosítója nem írhat át más fiókot.
      const [rows] = await connection.query('SELECT nev,email,jelszo_hash,szerep FROM felhasznalok ORDER BY email');
      sql += '\n-- FIÓKOK: csak tesztfiókokkal tedd nyilvános tárolóba.\n' + insert('felhasznalok', rows, ['nev','email','jelszo_hash','szerep']);
    }
    sql += 'COMMIT;\nSET SESSION sql_mode=@maison_saved_sql_mode;\n';
    await connection.commit();
    return sql;
  } catch (error) {
    await connection.rollback(); throw error;
  } finally { connection.release(); }
}
function createExporter(pool, {file=defaultFile, includeAccounts=true} = {}) {
  let running;
  return function exportSql() {
    if (running) return running;
    running = (async () => {
      const sql = await buildSnapshot(pool, includeAccounts);
      const existing = await fs.readFile(file,'utf8').catch(error => { if(error.code==='ENOENT') return ''; throw error; });
      if (existing === sql) return {changed:false, file};
      const temp = file + '.' + process.pid + '.' + crypto.randomBytes(6).toString('hex') + '.tmp';
      await fs.mkdir(path.dirname(file), {recursive:true});
      try { await fs.writeFile(temp, sql, {encoding:'utf8',flag:'wx'}); await fs.rename(temp, file); }
      finally { await fs.unlink(temp).catch(error=>{ if(error.code!=='ENOENT') throw error; }); }
      return {changed:true, file};
    })().finally(() => { running=undefined; });
    return running;
  };
}
function startAutoExport(pool, app, options = {}) {
  if (process.env.SQL_AUTO_EXPORT === 'false') return () => {};
  const run = createExporter(pool, {...options,includeAccounts:process.env.SQL_EXPORT_ACCOUNTS !== 'false'});
  let debounce, lastError;
  const exportNow = () => run().then(result => {
    lastError=undefined;
    if(result.changed) console.log('SQL pillanatkép frissítve: database/maison.sql');
  }).catch(error => {
    if(error.code!==lastError) console.error('Az SQL-export nem sikerült; az adatbázis módosítása megmaradt. Futtasd: npm run db:export. Hiba:',error.code||error.message);
    lastError=error.code||error.message;
  });
  app.locals.sqlExportTrigger = () => {
    clearTimeout(debounce); debounce=setTimeout(exportNow,150); debounce.unref();
  };
  // A közvetlen MySql.Data WPF-módosításokat és a CMD-s adminparancsokat is észleli.
  const timer = setInterval(exportNow,5000); timer.unref(); exportNow();
  return () => { clearInterval(timer); clearTimeout(debounce); delete app.locals.sqlExportTrigger; };
}
module.exports = {literal,buildSnapshot,createExporter,startAutoExport};
