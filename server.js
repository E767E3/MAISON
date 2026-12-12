require("dotenv").config();
const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const path = require("path");
const crypto = require("crypto"); // Kizárólag munkamenettokenekhez.
const {
  passwordHash,
  passwordCheck,
  isBcrypt,
} = require("./services/passwords");
const { withOptions, travelFees } = require("./services/booking-options");

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || "127.0.0.1";
const db = mysql.createPool({
  host: process.env.DB_HOST || "127.0.0.1",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "maison_projekt",
  port: Number(process.env.DB_PORT) || 3306,
  charset: "utf8mb4",
  dateStrings: true,
  waitForConnections: true,
  connectionLimit: 10,
});

app.disable("x-powered-by");
app.use(
  cors({
    origin: [`http://localhost:${PORT}`, `http://127.0.0.1:${PORT}`],
    credentials: true,
  }),
);
app.use(express.json({ limit: "128kb" }));
app.use(express.urlencoded({ extended: false, limit: "128kb" }));
app.use('/api', (req,res,next) => {
  if (!['GET','HEAD','OPTIONS'].includes(req.method)) res.once('finish', () => {
    if(res.statusCode>=200 && res.statusCode<300) app.locals.sqlExportTrigger?.();
  });
  next();
});
app.use(express.static(path.join(__dirname, "public")));
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    const origin = req.get("origin");
    if (
      origin &&
      ![`http://localhost:${PORT}`, `http://127.0.0.1:${PORT}`].includes(origin)
    ) {
      return fail(res, 403, "Idegen eredetű kérés nem engedélyezett.");
    }
    if (req.get("sec-fetch-site") === "cross-site")
      return fail(res, 403, "Idegen eredetű kérés.");
  }
  req.felhasznalo = null;
  const match = (req.get("cookie") || "").match(
    /(?:^|;\s*)maison_session=([a-f0-9]{64})(?:;|$)/,
  );
  if (!match) return next();
  req.tokenHash = crypto.createHash("sha256").update(match[1]).digest("hex");
  db.query(
    `SELECT f.id, f.nev, f.email, f.szerep FROM munkamenetek m
    JOIN felhasznalok f ON f.id = m.felhasznalo_id
    WHERE m.token_hash = ? AND m.lejar > UTC_TIMESTAMP()`,
    [req.tokenHash],
    (err, rows) => {
      if (err) return dbError(res, err);
      req.felhasznalo = rows[0] || null;
      next();
    },
  );
});

function ok(res, data, status = 200) {
  const send = () => res
    .status(status)
    .json({ success: true, data: attachGalleries(data) });
  const req = res.req;
  if (req?.felhasznalo?.szerep === "admin" && /^\/api\/kezelo\/(ingatlanok|autok|ruhak|ekszerek|csomagok)(?:\/\d+)?(?:\?|$)/.test(req.originalUrl) && ["POST","PUT","PATCH","DELETE"].includes(req.method)) {
    require("./services/audit").recordWebAudit(db,req,data).then(send).catch(error=>{console.error("Naplózási hiba:",error.code);send();});
    return;
  }
  return send();
}
function galleryUrls(row) {
  let extra = [];
  try {
    extra = JSON.parse(row.kepek_json || "[]");
  } catch (error) {
    extra = [];
  }
  if (!Array.isArray(extra)) extra = [];
  return [
    ...new Set(
      [row.kep, ...extra].filter(validImageUrl).map((url) => new URL(url).href),
    ),
  ].slice(0, 20);
}
function attachGalleries(value) {
  if (Array.isArray(value)) return value.map(attachGalleries);
  if (!value || typeof value !== "object") return value;
  const result = Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, attachGalleries(item)]),
  );
  if (typeof value.kep === "string") result.kepek = galleryUrls(value);
  return result;
}
function prepareGallery(body) {
  if (
    body.kepek !== undefined &&
    (!Array.isArray(body.kepek) ||
      body.kepek.length > 20 ||
      !body.kepek.every(validImageUrl))
  )
    return "A galéria legfeljebb 20 érvényes HTTP/HTTPS képlinket tartalmazhat.";
  let previous = [];
  try {
    previous = JSON.parse(body.kepek_json || "[]");
  } catch (error) {
    previous = [];
  }
  if (!Array.isArray(previous)) previous = [];
  const urls = [
    ...new Set(
      [
        body.kep,
        ...(body.kepek === undefined
          ? previous.slice(1).filter(validImageUrl)
          : body.kepek),
      ].map((url) => new URL(url).href),
    ),
  ];
  if (urls.length > 20)
    return "A borítóval együtt legfeljebb 20 kép adható meg.";
  body.kepek_json = JSON.stringify(urls);
  return null;
}
function fail(res, status, error) {
  return res.status(status).json({ success: false, error });
}
function dbError(res, err) {
  console.error("Adatbázis hiba:", err.code || err.message);
  return fail(
    res,
    503,
    "Adatbázishiba. Ellenőrizd a XAMPP MySQL-t, a .env fájlt és az SQL importot.",
  );
}
function text(value, max = 150) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}
function positiveId(value) {
  return /^(?:[1-9][0-9]{0,8})$/.test(String(value));
}
function requireUser(req, res, next) {
  if (!req.felhasznalo) return fail(res, 401, "Ehhez jelentkezz be.");
  next();
}
function requireAdmin(req, res, next) {
  if (!req.felhasznalo || req.felhasznalo.szerep !== "admin")
    return fail(res, 403, "Adminisztrátori jogosultság szükséges.");
  next();
}
function validImageUrl(value) {
  if (typeof value !== "string" || value.length > 2048) return false;
  try {
    const url = new URL(value);
    return (
      ["https:", "http:"].includes(url.protocol) &&
      url.href.length <= 2048 &&
      !!url.hostname &&
      !url.username &&
      !url.password
    );
  } catch (error) {
    return false;
  }
}
const categories = ["essential", "signature", "prive"];
const assetTables = ["ingatlanok", "autok", "ruhak", "ekszerek"];
const activePackage =
  "c.aktiv = 1 AND i.aktiv = 1 AND a.aktiv = 1 AND r.aktiv = 1 AND e.aktiv = 1";
const packageSql = `SELECT c.*, i.helyszin, i.ferohely, i.kep, i.kepek_json, i.medence, i.terasz, i.garazs, i.nev AS ingatlan_nev,
 a.nev AS auto_nev, r.nev AS ruha_nev, e.nev AS ekszer_nev
 FROM csomagok c JOIN ingatlanok i ON i.id = c.ingatlan_id
 JOIN autok a ON a.id = c.auto_id JOIN ruhak r ON r.id = c.ruha_id
 JOIN ekszerek e ON e.id = c.ekszer_id`;

app.get("/api/status", (req, res) => {
  db.query("SELECT DATABASE() AS adatbazis", (err, rows) => {
    if (err) return dbError(res, err);
    ok(res, { szerver: "MAISON", adatbazis: rows[0].adatbazis });
  });
});

app.get("/api/katalogus", (req, res) => {
  db.query(
    `SELECT k.*, (SELECT MIN(c.ar) FROM csomagok c
    JOIN ingatlanok i ON i.id=c.ingatlan_id JOIN autok a ON a.id=c.auto_id
    JOIN ruhak r ON r.id=c.ruha_id JOIN ekszerek e ON e.id=c.ekszer_id
    WHERE c.kategoria=k.kod AND ${activePackage}) AS ar_tol
    FROM kategoriak k ORDER BY k.sorrend`,
    (err, kategoriak) => {
      if (err) return dbError(res, err);
      db.query(
        packageSql + " WHERE " + activePackage + " ORDER BY c.id",
        (err, csomagok) => {
          if (err) return dbError(res, err);
          const sql = `SELECT 'stay' AS tipus,id,nev,kategoria,ar,leiras,leiras_en,kep,kepek_json,helyszin,ferohely,'uniszex' AS nem,medence,terasz,garazs FROM ingatlanok WHERE aktiv=1
        UNION ALL SELECT 'car',id,nev,kategoria,ar,leiras,leiras_en,kep,kepek_json,'',0,'uniszex',0,0,0 FROM autok WHERE aktiv=1
        UNION ALL SELECT 'style',id,nev,kategoria,ar,leiras,leiras_en,kep,kepek_json,'',0,nem,0,0,0 FROM ruhak WHERE aktiv=1
        UNION ALL SELECT 'jewel',id,nev,kategoria,ar,leiras,leiras_en,kep,kepek_json,'',0,nem,0,0,0 FROM ekszerek WHERE aktiv=1`;
          db.query(sql, (err, tetelek) => {
            if (err) return dbError(res, err);
            ok(res, {
              kategoriak,
              csomagok,
              tetelek,
              utazasi_dijak: travelFees,
            });
          });
        },
      );
    },
  );
});

function listPackages(req, res) {
  const { kategoria, helyszin, sorrend } = req.query;
  const guests=Number(req.query.vendegek||1);
  const amenities=["medence","terasz","garazs"];
  if(!Number.isInteger(guests)||guests<1||guests>30||amenities.some(k=>req.query[k]!==undefined&&!["0","1"].includes(req.query[k])))return fail(res,400,"Érvénytelen férőhely vagy felszereltségszűrő.");
  if (
    [kategoria, helyszin, sorrend].some(
      (value) => value !== undefined && typeof value !== "string",
    )
  ) {
    return fail(res, 400, "A keresési feltételek szöveges értékek legyenek.");
  }
  let sql = packageSql + " WHERE " + activePackage + " AND i.ferohely>=?";
  const params = [guests];
  for(const key of amenities)if(req.query[key]==="1")sql+=" AND i."+key+"=1";
  if (kategoria && kategoria !== "all") {
    sql += " AND c.kategoria = ?";
    params.push(kategoria);
  }
  if (helyszin && helyszin !== "all") {
    sql += " AND i.helyszin = ?";
    params.push(helyszin);
  }
  sql +=
    sorrend === "asc"
      ? " ORDER BY c.ar ASC, c.id"
      : sorrend === "desc"
        ? " ORDER BY c.ar DESC, c.id"
        : " ORDER BY c.id";
  db.query(sql, params, (err, rows) => {
    if (err) return dbError(res, err);
    ok(res, rows);
  });
}
app.get("/api/csomagok", listPackages);
app.get("/api/csomagok/kereses", listPackages);
app.get("/api/csomagok/:id", (req, res) => {
  db.query(
    packageSql + " WHERE " + activePackage + " AND (c.slug = ? OR c.id = ?)",
    [req.params.id, positiveId(req.params.id) ? Number(req.params.id) : 0],
    (err, rows) => {
      if (err) return dbError(res, err);
      if (!rows.length) return fail(res, 404, "A csomag nem található.");
      ok(res, rows[0]);
    },
  );
});

// Minden adatbázistábla neve engedélyezett listából jön, az értékek paraméterezettek.
assetTables.forEach((tabla) => {
  app.get("/api/" + tabla, (req, res) => {
    if (
      [req.query.kategoria, req.query.nev].some(
        (value) => value !== undefined && typeof value !== "string",
      )
    ) {
      return fail(res, 400, "Hibás keresési feltétel.");
    }
    let sql = "SELECT * FROM " + tabla + " WHERE aktiv = 1";
    const params = [];
    if (req.query.kategoria) {
      sql += " AND kategoria = ?";
      params.push(req.query.kategoria);
    }
    if (req.query.nev) {
      sql += " AND nev LIKE ?";
      params.push("%" + text(req.query.nev) + "%");
    }
    db.query(sql + " ORDER BY ar, id", params, (err, rows) => {
      if (err) return dbError(res, err);
      ok(res, rows);
    });
  });
});

function validDates(body) {
  const date = body.erkezes;
  const nights = Number(body.ejszakak);
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date))
    return false;
  const parsed = new Date(date + "T12:00:00Z");
  if (
    !Number.isFinite(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== date
  )
    return false;
  const now = new Date();
  const today =
    now.getFullYear() +
    "-" +
    String(now.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(now.getDate()).padStart(2, "0");
  return (
    date >= today &&
    date <= String(now.getFullYear() + 2) + "-12-31" &&
    Number.isInteger(nights) &&
    nights >= 1 &&
    nights <= 14
  );
}

// A kliens által küldött árakat nem fogadjuk el, minden ár MySQL-ből készül.
function calculate(body, callback, connection = db) {
  const finish = (err, data, capacity) => {
    if (err) return callback(err);
    try {
      require('./services/experience-service').enhanceQuote(body, withOptions(body, data, capacity), connection).then(result => callback(null, result)).catch(error => callback(error));
    } catch (error) {
      callback({ status: error.status || 400, message: error.message });
    }
  };
  if (!validDates(body))
    return callback({
      status: 400,
      message:
        "Érvényes jövőbeli érkezést és 1–14 egész éjszakát adj meg (legfeljebb 2 évre előre).",
    });
  const nights = Number(body.ejszakak);
  if (body.csomag_id) {
    if (!positiveId(body.csomag_id))
      return callback({ status: 400, message: "Hibás csomagazonosító." });
    connection.query(
      packageSql + " WHERE c.id = ? AND " + activePackage,
      [body.csomag_id],
      (err, rows) => {
        if (err) return callback(err);
        if (!rows.length)
          return callback({
            status: 404,
            message: "Ez a csomag már nem érhető el.",
          });
        const c = rows[0];
        finish(
          null,
          {
            csomag_id: c.id,
            nev: c.nev,
            kep: c.kep,
            ingatlan_id: c.ingatlan_id,
            auto_id: c.auto_id,
            ruha_id: c.ruha_id,
            ekszer_id: c.ekszer_id,
            napi_alap: c.ar,
            napi_felar: 0,
            osszeg: c.ar * nights,
            ejszakak: nights,
            erkezes: body.erkezes,
            tetelek: [c.ingatlan_nev, c.auto_nev, c.ruha_nev, c.ekszer_nev],
          },
          c.ferohely,
        );
      },
    );
    return;
  }
  const ids = [body.ingatlan_id, body.auto_id, body.ruha_id, body.ekszer_id];
  if (!ids.every(positiveId))
    return callback({
      status: 400,
      message: "Mind a négy összetevőt válaszd ki.",
    });
  const sql = `SELECT i.id AS ingatlan_id,a.id AS auto_id,r.id AS ruha_id,e.id AS ekszer_id,
    i.kep,i.ferohely,i.nev AS ingatlan_nev,a.nev AS auto_nev,r.nev AS ruha_nev,e.nev AS ekszer_nev,
    (i.ar+a.ar+r.ar+e.ar) AS alap FROM ingatlanok i
    JOIN autok a ON a.id=? JOIN ruhak r ON r.id=? JOIN ekszerek e ON e.id=?
    WHERE i.id=? AND i.aktiv=1 AND a.aktiv=1 AND r.aktiv=1 AND e.aktiv=1`;
  connection.query(sql, [ids[1], ids[2], ids[3], ids[0]], (err, rows) => {
    if (err) return callback(err);
    if (!rows.length)
      return callback({
        status: 404,
        message: "Egy kiválasztott tétel már nem érhető el.",
      });
    const c = rows[0];
    const fee = Math.round(c.alap * 0.1);
    finish(
      null,
      {
        csomag_id: null,
        nev: "Személyes MAISON-élmény",
        kep: c.kep,
        ingatlan_id: c.ingatlan_id,
        auto_id: c.auto_id,
        ruha_id: c.ruha_id,
        ekszer_id: c.ekszer_id,
        napi_alap: c.alap,
        napi_felar: fee,
        osszeg: (c.alap + fee) * nights,
        ejszakak: nights,
        erkezes: body.erkezes,
        tetelek: [c.ingatlan_nev, c.auto_nev, c.ruha_nev, c.ekszer_nev],
      },
      c.ferohely,
    );
  });
}
function calculationError(res, err) {
  return err.status ? fail(res, err.status, err.message) : dbError(res, err);
}
app.post("/api/arak", (req, res) =>
  calculate(req.body, (err, data) => {
    if (err) return calculationError(res, err);
    ok(res, data);
  }),
);
app.post("/api/erdeklodesek", (req, res) => {
  const nev = text(req.body.nev, 81);
  const email = text(req.body.email, 151).toLowerCase();
  const uzenet = text(req.body.uzenet, 1001);
  if (
    nev.length < 2 ||
    nev.length > 80 ||
    email.length > 150 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    uzenet.length > 1000
  )
    return fail(
      res,
      400,
      "Ellenőrizd a nevet, az e-mail-címet és az üzenet hosszát.",
    );
  if (req.body.elfogadva !== true)
    return fail(res, 400, "Az érdeklődés mentését jóvá kell hagynod.");
  calculate(req.body, (err, data) => {
    if (err) return calculationError(res, err);
    const sql = `INSERT INTO erdeklodesek (felhasznalo_id,csomag_id,ingatlan_id,auto_id,ruha_id,ekszer_id,nev,email,uzenet,erkezes,ejszakak,napi_alap,napi_felar,osszeg,tetelek_json,opciok_json)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`;
    const params = [
      req.felhasznalo ? req.felhasznalo.id : null,
      data.csomag_id,
      data.ingatlan_id,
      data.auto_id,
      data.ruha_id,
      data.ekszer_id,
      nev,
      email,
      uzenet,
      data.erkezes,
      data.ejszakak,
      data.napi_alap,
      data.napi_felar,
      data.osszeg,
      JSON.stringify(data.tetelek),
      JSON.stringify(data.opciok),
    ];
    db.query(sql, params, (err, result) => {
      if (err) return dbError(res, err);
      ok(res, { id: result.insertId, ...data }, 201);
    });
  });
});
app.get("/api/erdeklodesek", requireUser, (req, res) => {
  db.query(
    "SELECT id,erkezes,ejszakak,osszeg,tetelek_json,allapot,letrehozva FROM erdeklodesek WHERE felhasznalo_id=? ORDER BY id DESC",
    [req.felhasznalo.id],
    (err, rows) => {
      if (err) return dbError(res, err);
      ok(res, rows);
    },
  );
});

function createSession(req, res, user, remember) {
  const token = crypto.randomBytes(32).toString("hex");
  const hash = crypto.createHash("sha256").update(token).digest("hex");
  const seconds = remember ? 7 * 24 * 3600 : 8 * 3600;
  db.query(
    "INSERT INTO munkamenetek (token_hash,felhasznalo_id,lejar) VALUES (?,?,DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? SECOND))",
    [hash, user.id, seconds],
    (err) => {
      if (err) return dbError(res, err);
      res.cookie("maison_session", token, {
        httpOnly: true,
        sameSite: "strict",
        secure: false,
        path: "/",
        ...(remember ? { maxAge: seconds * 1000 } : {}),
      });
      ok(res, {
        id: user.id,
        nev: user.nev,
        email: user.email,
        szerep: user.szerep,
      });
    },
  );
}
// Egyszerű helyi próbálkozáskorlát, hogy a belépést ne lehessen korlátlanul próbálgatni.
const attempts = new Map();
function authLimit(req, res, next) {
  const now = Date.now();
  const key = req.ip;
  if (attempts.size > 2000)
    for (const [k, v] of attempts) if (v.until < now) attempts.delete(k);
  let record = attempts.get(key);
  if (!record || record.until < now)
    record = { count: 0, until: now + 10 * 60 * 1000 };
  record.count++;
  attempts.set(key, record);
  if (record.count > 30)
    return fail(res, 429, "Túl sok próbálkozás. Próbáld újra 10 perc múlva.");
  next();
}
app.get("/api/fiok", (req, res) => ok(res, req.felhasznalo));
app.post("/api/regisztracio", authLimit, (req, res) => {
  const nev = text(req.body.nev, 81);
  const email = text(req.body.email, 151).toLowerCase();
  const password = req.body.jelszo;
  if (
    nev.length < 2 ||
    nev.length > 80 ||
    email.length > 150 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    typeof password !== "string" ||
    password.length < 8 ||
    Buffer.byteLength(password, "utf8") > 72
  )
    return fail(
      res,
      400,
      "Érvényes név, e-mail és legalább 8 karakteres, legfeljebb 72 UTF-8 bájtos jelszó szükséges.",
    );
  passwordHash(password, (err, hash) => {
    if (err) return fail(res, 500, "A jelszó feldolgozása nem sikerült.");
    db.query(
      "INSERT INTO felhasznalok (nev,email,jelszo_hash) VALUES (?,?,?)",
      [nev, email, hash],
      (err, result) => {
        if (err && err.code === "ER_DUP_ENTRY")
          return fail(res, 409, "Ez az e-mail-cím már regisztrálva van.");
        if (err) return dbError(res, err);
        ok(res, { id: result.insertId, nev, email }, 201);
      },
    );
  });
});
app.post("/api/bejelentkezes", authLimit, (req, res) => {
  const email = text(req.body.email, 151).toLowerCase();
  const password = req.body.jelszo;
  if (
    typeof password !== "string" ||
    password.length < 1 ||
    password.length > 128 ||
    !email
  )
    return fail(res, 400, "Add meg az e-mail-címet és a jelszót.");
  db.query("SELECT * FROM felhasznalok WHERE email=?", [email], (err, rows) => {
    if (err) return dbError(res, err);
    if (!rows.length) return fail(res, 401, "Hibás e-mail-cím vagy jelszó.");
    passwordCheck(password, rows[0].jelszo_hash, (err, valid) => {
      if (err) return fail(res, 500, "A belépés most nem sikerült.");
      if (!valid) return fail(res, 401, "Hibás e-mail-cím vagy jelszó.");
      if (req.tokenHash)
        db.query(
          "DELETE FROM munkamenetek WHERE token_hash=?",
          [req.tokenHash],
          () => {},
        );
      // A korábbi scrypt fiókok az első sikeres belépésnél automatikusan átállnak.
      if (!isBcrypt(rows[0].jelszo_hash)) {
        if (Buffer.byteLength(password, "utf8") > 72)
          return fail(
            res,
            409,
            "Régi, 72 bájtnál hosszabb jelszó. Az átálláshoz kérj helyi jelszócserét az üzemeltetőtől.",
          );
        return passwordHash(password, (err, hash) => {
          if (err) return fail(res, 500, "A jelszó átállítása nem sikerült.");
          db.query(
            "UPDATE felhasznalok SET jelszo_hash=? WHERE id=? AND jelszo_hash=?",
            [hash, rows[0].id, rows[0].jelszo_hash],
            (err) => {
              if (err) return dbError(res, err);
              createSession(req, res, rows[0], req.body.megjegyez === true);
            },
          );
        });
      }
      createSession(req, res, rows[0], req.body.megjegyez === true);
    });
  });
});
app.post("/api/kijelentkezes", (req, res) => {
  function done() {
    res.clearCookie("maison_session", {
      httpOnly: true,
      sameSite: "strict",
      path: "/",
    });
    ok(res, null);
  }
  if (!req.tokenHash) return done();
  db.query(
    "DELETE FROM munkamenetek WHERE token_hash=?",
    [req.tokenHash],
    (err) => {
      if (err) return dbError(res, err);
      done();
    },
  );
});
app.get("/api/kedvencek", requireUser, (req, res) => {
  db.query(
    "SELECT c.slug FROM kedvencek k JOIN csomagok c ON c.id=k.csomag_id WHERE k.felhasznalo_id=?",
    [req.felhasznalo.id],
    (err, rows) => {
      if (err) return dbError(res, err);
      ok(
        res,
        rows.map((r) => r.slug),
      );
    },
  );
});
app.post("/api/kedvencek", requireUser, (req, res) => {
  db.query(
    "INSERT IGNORE INTO kedvencek (felhasznalo_id,csomag_id) SELECT ?,id FROM csomagok WHERE slug=? AND aktiv=1",
    [req.felhasznalo.id, text(req.body.slug, 80)],
    (err, result) => {
      if (err) return dbError(res, err);
      if (!result.affectedRows)
        return ok(res, { message: "Már mentve vagy nem elérhető." });
      ok(res, { message: "Kedvenc mentve." }, 201);
    },
  );
});
app.delete("/api/kedvencek/:slug", requireUser, (req, res) => {
  db.query(
    "DELETE k FROM kedvencek k JOIN csomagok c ON c.id=k.csomag_id WHERE k.felhasznalo_id=? AND c.slug=?",
    [req.felhasznalo.id, req.params.slug],
    (err) => {
      if (err) return dbError(res, err);
      ok(res, null);
    },
  );
});

// A telepítő a public mappán kívül van, minden letöltésnél új jogosultságellenőrzéssel.
app.get("/api/admin/letoltes", requireAdmin, (req, res) => {
  res.download(
    path.join(__dirname, "downloads", "MAISON_Admin_Windows.zip"),
    "MAISON_Admin_Windows.zip",
    (err) => {
      if (err && !res.headersSent)
        fail(
          res,
          503,
          "A WPF csomag még nincs elkészítve. Futtasd Windows alatt: npm run admin:build",
        );
    },
  );
});
require("./services/comfort-routes")({app,db,validDates,ok,fail,dbError});
require("./services/cart-routes")({
  app,
  db,
  calculate,
  requireUser,
  requireAdmin,
  ok,
  fail,
  dbError,
  calculationError,
});

// A mintákhoz hasonló GET / POST / PUT / PATCH / DELETE katalóguskezelés.
app.use("/api/kezelo", requireAdmin);
const packageFields = [
  "slug",
  "nev",
  "kategoria",
  "ingatlan_id",
  "auto_id",
  "ruha_id",
  "ekszer_id",
  "ar",
  "cimke",
  "leiras",
  "aktiv",
];
packageFields.push("leiras_en");
function validatePackage(body) {
  body.leiras_en ??= "";
  if(typeof body.leiras_en!=="string"||body.leiras_en.length>5000)return "Az angol leírás legfeljebb 5000 karakter lehet.";
  if (
    typeof body.slug !== "string" ||
    !/^[a-z0-9][a-z0-9-]{1,79}$/.test(body.slug)
  )
    return "A rövid név 2–80 kisbetű, szám vagy kötőjel legyen.";
  if (
    typeof body.nev !== "string" ||
    body.nev.trim().length < 2 ||
    body.nev.length > 150 ||
    !categories.includes(body.kategoria)
  )
    return "Név és kategória szükséges.";
  if (
    !["ingatlan_id", "auto_id", "ruha_id", "ekszer_id"].every((key) =>
      positiveId(body[key]),
    )
  )
    return "Mind a négy összetevőt válaszd ki.";
  if (
    !Number.isInteger(Number(body.ar)) ||
    Number(body.ar) < 1 ||
    Number(body.ar) > 10000000
  )
    return "Az ár 1–10 000 000 közötti egész szám legyen.";
  if (
    typeof body.cimke !== "string" ||
    body.cimke.length > 150 ||
    typeof body.leiras !== "string" ||
    body.leiras.length > 5000 ||
    ![0, 1].includes(Number(body.aktiv))
  )
    return "Ellenőrizd a címkét, leírást és állapotot.";
  return null;
}
function packageError(res, err) {
  if (err.code === "ER_DUP_ENTRY")
    return fail(res, 409, "Ez a rövid név már foglalt.");
  if (err.code === "ER_NO_REFERENCED_ROW_2")
    return fail(res, 400, "Egy kiválasztott összetevő nem létezik.");
  if (err.code === "ER_ROW_IS_REFERENCED_2")
    return fail(
      res,
      409,
      "Érdeklődés hivatkozik a csomagra. Állítsd inkább inaktívra.",
    );
  return dbError(res, err);
}
app.get("/api/kezelo/csomagok", (req, res) => {
  db.query(packageSql + " ORDER BY c.id", (err, rows) => {
    if (err) return dbError(res, err);
    ok(res, rows);
  });
});
app.get("/api/kezelo/csomagok/:id", (req, res) => {
  db.query(packageSql + " WHERE c.id=?", [req.params.id], (err, rows) => {
    if (err) return dbError(res, err);
    if (!rows.length) return fail(res, 404, "A csomag nem található.");
    ok(res, rows[0]);
  });
});
app.post("/api/kezelo/csomagok", (req, res) => {
  const error = validatePackage(req.body);
  if (error) return fail(res, 400, error);
  db.query(
    "INSERT INTO csomagok (" +
      packageFields.join(",") +
      ") VALUES (" +
      packageFields.map(() => "?").join(",") +
      ")",
    packageFields.map((f) => req.body[f]),
    (err, result) => {
      if (err) return packageError(res, err);
      ok(res, { id: result.insertId }, 201);
    },
  );
});
function updatePackage(req, res) {
  if (
    !Object.keys(req.body).length ||
    Object.keys(req.body).some((f) => !packageFields.includes(f))
  )
    return fail(res, 400, "Üres kérés vagy ismeretlen mező.");
  db.query(
    "SELECT * FROM csomagok WHERE id=?",
    [req.params.id],
    (err, rows) => {
      if (err) return dbError(res, err);
      if (!rows.length) return fail(res, 404, "A csomag nem található.");
      const body =
        req.method === "PATCH" ? { ...rows[0], ...req.body } : req.body;
      const error = validatePackage(body);
      if (error) return fail(res, 400, error);
      db.query(
        "UPDATE csomagok SET " +
          packageFields.map((f) => f + "=?").join(",") +
          " WHERE id=?",
        [...packageFields.map((f) => body[f]), req.params.id],
        (err) => {
          if (err) return packageError(res, err);
          ok(res, { id: Number(req.params.id) });
        },
      );
    },
  );
}
app.put("/api/kezelo/csomagok/:id", updatePackage);
app.patch("/api/kezelo/csomagok/:id", updatePackage);
app.delete("/api/kezelo/csomagok/:id", (req, res) => {
  db.query(
    "DELETE FROM csomagok WHERE id=?",
    [req.params.id],
    (err, result) => {
      if (err) return packageError(res, err);
      if (!result.affectedRows)
        return fail(res, 404, "A csomag nem található.");
      ok(res, null);
    },
  );
});
assetTables.forEach((tabla) => {
  app.get("/api/kezelo/" + tabla, (req, res) =>
    db.query("SELECT * FROM " + tabla + " ORDER BY id", (err, rows) => {
      if (err) return dbError(res, err);
      ok(res, rows);
    }),
  );
  app.get("/api/kezelo/" + tabla + "/:id", (req, res) =>
    db.query(
      "SELECT * FROM " + tabla + " WHERE id=?",
      [req.params.id],
      (err, rows) => {
        if (err) return dbError(res, err);
        if (!rows.length) return fail(res, 404, "Nincs ilyen tétel.");
        ok(res, rows[0]);
      },
    ),
  );
  const fields =
    tabla === "ingatlanok"
      ? [
          "nev",
          "helyszin",
          "kategoria",
          "ar",
          "ferohely",
          "leiras",
          "kep",
          "aktiv",
        ]
      : ["nev", "kategoria", "ar", "leiras", "kep", "aktiv"];
  fields.push("kepek_json", "leiras_en");
  if(tabla==="ingatlanok")fields.push("medence","terasz","garazs");
  if (["ruhak", "ekszerek"].includes(tabla)) fields.push("nem");
  function validate(body) {
    if(tabla==="ingatlanok")for(const key of ["medence","terasz","garazs"]){body[key]??=0;if(![0,1].includes(Number(body[key])))return "A felszereltség értéke 0 vagy 1 legyen.";}
    body.leiras_en ??= "";
    if(typeof body.leiras_en!=="string"||body.leiras_en.length>5000)return "Az angol leírás legfeljebb 5000 karakter lehet.";
    if (["ruhak", "ekszerek"].includes(tabla)) {
      if (body.nem === undefined) body.nem = "uniszex";
      if (!["ferfi", "no", "uniszex"].includes(body.nem)) return "Érvényes férfi/női/uniszex kollekció szükséges.";
    }
    if (
      typeof body.nev !== "string" ||
      body.nev.trim().length < 2 ||
      body.nev.length > 150 ||
      !categories.includes(body.kategoria)
    )
      return "Név és érvényes kategória szükséges.";
    if (
      !Number.isInteger(Number(body.ar)) ||
      Number(body.ar) < 1 ||
      Number(body.ar) > 10000000
    )
      return "Az ár 1–10 000 000 közötti egész szám legyen.";
    if (
      typeof body.leiras !== "string" ||
      body.leiras.length > 5000 ||
      !validImageUrl(body.kep)
    )
      return "Leírás és teljes http:// vagy https:// képlink szükséges (legfeljebb 2048 karakter).";
    body.kep = new URL(body.kep).href;
    const galleryError = prepareGallery(body);
    if (galleryError) return galleryError;
    if (![0, 1].includes(Number(body.aktiv)))
      return "Az aktív mező 0 vagy 1 legyen.";
    if (
      tabla === "ingatlanok" &&
      (typeof body.helyszin !== "string" ||
        !body.helyszin.trim() ||
        body.helyszin.length > 100 ||
        !Number.isInteger(Number(body.ferohely)) ||
        Number(body.ferohely) < 1 ||
        Number(body.ferohely) > 30)
    )
      return "Helyszín és 1–30 közötti férőhely szükséges.";
    return null;
  }
  app.post("/api/kezelo/" + tabla, (req, res) => {
    if (Object.hasOwn(req.body, "kepek_json"))
      return fail(res, 400, "A képeket kepek tömbként add meg.");
    const error = validate(req.body);
    if (error) return fail(res, 400, error);
    db.query(
      "INSERT INTO " +
        tabla +
        " (" +
        fields.join(",") +
        ") VALUES (" +
        fields.map(() => "?").join(",") +
        ")",
      fields.map((f) => req.body[f]),
      (err, result) => {
        if (err) return dbError(res, err);
        ok(res, { id: result.insertId }, 201);
      },
    );
  });
  function update(req, res) {
    if (
      Object.keys(req.body).some(
        (f) => f === "kepek_json" || (!fields.includes(f) && f !== "kepek"),
      )
    )
      return fail(res, 400, "Ismeretlen mező.");
    if (!Object.keys(req.body).length)
      return fail(res, 400, "Nincs módosítandó mező.");
    db.query(
      "SELECT * FROM " + tabla + " WHERE id=?",
      [req.params.id],
      (err, rows) => {
        if (err) return dbError(res, err);
        if (!rows.length) return fail(res, 404, "Nincs ilyen tétel.");
        const data = { ...rows[0], ...req.body };
        if (
          req.method === "PUT" &&
          fields
            .filter((f) => f !== "kepek_json" && f !== "nem" && f !== "leiras_en")
            .some((f) => req.body[f] === undefined)
        )
          return fail(res, 400, "Teljes módosításnál minden mező kötelező.");
        const error = validate(data);
        if (error) return fail(res, 400, error);
        db.query(
          "UPDATE " +
            tabla +
            " SET " +
            fields.map((f) => f + "=?").join(",") +
            " WHERE id=?",
          [...fields.map((f) => data[f]), req.params.id],
          (err) => {
            if (err) return dbError(res, err);
            ok(res, {
              id: Number(req.params.id),
              ...Object.fromEntries(fields.map((f) => [f, data[f]])),
            });
          },
        );
      },
    );
  }
  app.put("/api/kezelo/" + tabla + "/:id", update);
  app.patch("/api/kezelo/" + tabla + "/:id", update);
  app.delete("/api/kezelo/" + tabla + "/:id", (req, res) => {
    db.query(
      "DELETE FROM " + tabla + " WHERE id=?",
      [req.params.id],
      (err, result) => {
        if (err && err.code === "ER_ROW_IS_REFERENCED_2")
          return fail(
            res,
            409,
            "Csomag vagy érdeklődés használja ezt a tételt. Törlés helyett állítsd inaktívra.",
          );
        if (err) return dbError(res, err);
        if (!result.affectedRows) return fail(res, 404, "Nincs ilyen tétel.");
        ok(res, null);
      },
    );
  });
});
require('./services/salon-routes')({app,db,requireUser,requireAdmin,ok,fail,dbError,packageSql,activePackage});
require('./services/experience-routes')({app,db,calculate,validDates,requireUser,requireAdmin,ok,fail,dbError,passwordHash,passwordCheck});
const { attachContactRoutes } = require('./services/contact-routes');
attachContactRoutes(app, db, { requireAdmin, ok, fail, dbError });
const { startAutoExport } = require('./services/sql-export');
app.use("/api", (req, res) => fail(res, 404, "Végpont nem található."));
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  fail(res, 400, "Hibás vagy túl nagy kérés.");
});

if (require.main === module) {
  db.getConnection((err, connection) => {
    if (err) {
      console.error(
        "Nem sikerült kapcsolódni. Indítsd a XAMPP MySQL-t, importáld a database/maison.sql fájlt és ellenőrizd a .env fájlt.",
      );
      console.error(err.code);
      db.end();
      process.exitCode = 1;
      return;
    }
    connection.release();
    startAutoExport(db, app);
    console.log("Sikeres MySQL kapcsolat: " + process.env.DB_NAME);
    app.listen(PORT, HOST, () =>
      console.log(`MAISON: http://localhost:${PORT}`),
    );
  });
}
module.exports = { app, db, passwordHash, calculate, validDates };
