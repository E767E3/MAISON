// A kosár és a demó pénztár külön modul. Valódi fizetési szolgáltató nincs bekötve.
module.exports = ({
  app,
  db,
  calculate,
  requireUser,
  requireAdmin,
  ok,
  fail,
  dbError,
  calculationError,
}) => {
  const query = (connection, sql, params = []) =>
    new Promise((resolve, reject) =>
      connection.query(sql, params, (err, rows) =>
        err ? reject(err) : resolve(rows),
      ),
    );
  const quote = (body, connection = db) =>
    new Promise((resolve, reject) =>
      calculate(
        body,
        (err, data) => (err ? reject(err) : resolve(data)),
        connection,
      ),
    );
  const fromJson = (value) =>
    typeof value === "string" ? JSON.parse(value) : value;
  const selection = (data) => ({
    csomag_id: data.csomag_id,
    ingatlan_id: data.ingatlan_id,
    auto_id: data.auto_id,
    ruha_id: data.ruha_id,
    ekszer_id: data.ekszer_id,
    erkezes: data.erkezes,
    ejszakak: data.ejszakak,
    ...data.opciok,
  });
  const handle = (fn) => (req, res) =>
    Promise.resolve(fn(req, res)).catch((err) => calculationError(res, err));
  async function cart(userId, connection = db, lock = false) {
    const rows = await query(
      connection,
      "SELECT id,valasztas_json FROM kosar_tetelek WHERE felhasznalo_id=? ORDER BY id" +
        (lock ? " FOR UPDATE" : ""),
      [userId],
    );
    const items = [];
    for (const row of rows) {
      try {
        items.push({
          id: row.id,
          valasztas: fromJson(row.valasztas_json),
          ajanlat: await quote(fromJson(row.valasztas_json), connection),
        });
      } catch (err) {
        if (!err.status) throw err;
        items.push({ id: row.id, valasztas: fromJson(row.valasztas_json), hiba: err.message });
      }
    }
    return {
      tetelek: items,
      osszeg: items.reduce(
        (sum, item) => sum + (item.ajanlat ? item.ajanlat.osszeg : 0),
        0,
      ),
      ervenyes: items.every((item) => !item.hiba),
    };
  }
  app.get(
    "/api/kosar",
    requireUser,
    handle(async (req, res) => ok(res, await cart(req.felhasznalo.id))),
  );
  app.post(
    "/api/kosar",
    requireUser,
    handle(async (req, res) => {
      const data = await quote(req.body);
      // Egy felhasználó rekordjának zárolása sorosítja a kosárba írást és a pénztárat.
      const connection = await db.promise().getConnection();
      try {
        await connection.beginTransaction();
        await connection.query(
          "SELECT id FROM felhasznalok WHERE id=? FOR UPDATE",
          [req.felhasznalo.id],
        );
        const [rows] = await connection.query(
          "SELECT COUNT(*) AS db FROM kosar_tetelek WHERE felhasznalo_id=?",
          [req.felhasznalo.id],
        );
        if (rows[0].db >= 10) {
          await connection.rollback();
          return fail(res, 400, "Legfeljebb 10 összeállítás lehet a kosárban.");
        }
        const [result] = await connection.query(
          "INSERT INTO kosar_tetelek (felhasznalo_id,valasztas_json) VALUES (?,?)",
          [req.felhasznalo.id, JSON.stringify(selection(data))],
        );
        await connection.commit();
        ok(res, { id: result.insertId, ajanlat: data }, 201);
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    }),
  );
  app.get("/api/kosar/:id",requireUser,handle(async(req,res)=>{
    if(!/^\d+$/.test(req.params.id))return fail(res,400,"Hibás kosárazonosító.");
    const rows=await query(db,"SELECT id,valasztas_json FROM kosar_tetelek WHERE id=? AND felhasznalo_id=?",[req.params.id,req.felhasznalo.id]);
    if(!rows.length)return fail(res,404,"Nincs ilyen saját kosártétel.");
    ok(res,{id:rows[0].id,valasztas:fromJson(rows[0].valasztas_json)});
  }));
  app.put("/api/kosar/:id",requireUser,handle(async(req,res)=>{
    if(!/^\d+$/.test(req.params.id))return fail(res,400,"Hibás kosárazonosító.");
    const conn=await db.promise().getConnection();
    try{
      await conn.beginTransaction();
      await conn.query("SELECT id FROM felhasznalok WHERE id=? FOR UPDATE",[req.felhasznalo.id]);
      const [rows]=await conn.query("SELECT id FROM kosar_tetelek WHERE id=? AND felhasznalo_id=? FOR UPDATE",[req.params.id,req.felhasznalo.id]);
      if(!rows.length){await conn.rollback();return fail(res,404,"Nincs ilyen saját kosártétel.");}
      const data=await quote(req.body,conn.connection);
      await conn.query("UPDATE kosar_tetelek SET valasztas_json=? WHERE id=? AND felhasznalo_id=?",[JSON.stringify(selection(data)),req.params.id,req.felhasznalo.id]);
      await conn.commit();ok(res,{id:Number(req.params.id),ajanlat:data});
    }catch(e){await conn.rollback();throw e}finally{conn.release()}
  }));
  app.delete(
    "/api/kosar/:id",
    requireUser,
    handle(async (req, res) => {
      const result = await query(
        db,
        "DELETE FROM kosar_tetelek WHERE id=? AND felhasznalo_id=?",
        [req.params.id, req.felhasznalo.id],
      );
      if (!result.affectedRows)
        return fail(res, 404, "Nincs ilyen saját kosártétel.");
      ok(res, null);
    }),
  );
  app.get(
    "/api/rendelesek",
    requireUser,
    handle(async (req, res) => {
      const rows = await query(
        db,
        "SELECT id,osszeg,tetelek_json,letrehozva FROM demo_rendelesek WHERE felhasznalo_id=? ORDER BY id DESC",
        [req.felhasznalo.id],
      );
      ok(
        res,
        rows.map((row) => ({
          ...row,
          demo: true,
          tetelek: fromJson(row.tetelek_json),
        })),
      );
    }),
  );
  app.post(
    "/api/penztar/demo",
    requireUser,
    handle(async (req, res) => {
      const b = req.body;
      if (
        b.demo_elfogadva !== true ||
        typeof b.nev !== "string" ||
        b.nev.trim().length < 2 ||
        b.nev.length > 80 ||
        typeof b.email !== "string" ||
        b.email.length > 150 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email) ||
        !/^[a-f0-9-]{36}$/.test(b.kulcs || "")
      )
        return fail(
          res,
          400,
          "Név, e-mail, demó hozzájárulás és érvényes kérésazonosító szükséges.",
        );
      if (
        Object.keys(b).some(
          (key) =>
            ![
              "nev",
              "email",
              "demo_elfogadva",
              "kulcs",
              "elvart_osszeg",
            ].includes(key),
        )
      )
        return fail(
          res,
          400,
          "Csak a demó pénztár megadott mezői küldhetők el. Bankkártyaadatot ne adj meg.",
        );
      const promiseConnection = await db.promise().getConnection();
      const connection = promiseConnection.connection;
      try {
        await promiseConnection.beginTransaction();
        await query(
          connection,
          "SELECT id FROM felhasznalok WHERE id=? FOR UPDATE",
          [req.felhasznalo.id],
        );
        const previous = await query(
          connection,
          "SELECT id,osszeg FROM demo_rendelesek WHERE felhasznalo_id=? AND keres_kulcs=?",
          [req.felhasznalo.id, b.kulcs],
        );
        if (previous.length) {
          await promiseConnection.commit();
          return ok(res, { ...previous[0], demo: true });
        }
        const data = await cart(req.felhasznalo.id, connection, true);
        if (!data.tetelek.length || !data.ervenyes) {
          await promiseConnection.rollback();
          return fail(
            res,
            409,
            "A kosár üres vagy lejárt tételt tartalmaz. Ellenőrizd a kosarat.",
          );
        }
        if (Number(b.elvart_osszeg) !== data.osszeg) {
          await promiseConnection.rollback();
          return fail(
            res,
            409,
            "Az ár megváltozott. Frissítsd a pénztárat, és nézd át az új összeget.",
          );
        }
        const result = await query(
          connection,
          "INSERT INTO demo_rendelesek (felhasznalo_id,nev,email,osszeg,tetelek_json,keres_kulcs) VALUES (?,?,?,?,?,?)",
          [
            req.felhasznalo.id,
            b.nev.trim(),
            b.email.trim().toLowerCase(),
            data.osszeg,
            JSON.stringify(data.tetelek.map((item) => item.ajanlat)),
            b.kulcs,
          ],
        );
        await query(
          connection,
          "DELETE FROM kosar_tetelek WHERE felhasznalo_id=?",
          [req.felhasznalo.id],
        );
        await require('./experience-service').reserveOrder(connection, result.insertId, data.tetelek.map(item => item.ajanlat));
        await promiseConnection.commit();
        ok(res, { id: result.insertId, osszeg: data.osszeg, demo: true }, 201);
      } catch (err) {
        await promiseConnection.rollback();
        throw err;
      } finally {
        promiseConnection.release();
      }
    }),
  );
  app.get(
    "/api/kezelo/erdeklodesek",
    requireAdmin,
    handle(async (req, res) =>
      ok(
        res,
        await query(
          db,
          "SELECT * FROM erdeklodesek ORDER BY id DESC LIMIT 200",
        ),
      ),
    ),
  );
  app.get(
    "/api/kezelo/demo-rendelesek",
    requireAdmin,
    handle(async (req, res) =>
      ok(
        res,
        await query(
          db,
          "SELECT id,nev,email,osszeg,tetelek_json,allapot,letrehozva FROM demo_rendelesek ORDER BY id DESC LIMIT 200",
        ),
      ),
    ),
  );
};
