const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { JSDOM, ResourceLoader, CookieJar, VirtualConsole } = require("jsdom");
const { app, db } = require("../server");
const sql = (q, p = []) =>
  new Promise((resolve, reject) =>
    db.query(q, p, (e, r) => (e ? reject(e) : resolve(r))),
  );
let server, userId;
const created = [];
const windows = [];
let checks = 0;
function check(value, message) {
  assert.ok(value, message);
  checks++;
  console.log("OK: " + message);
}
async function waitFor(fn) {
  const deadline = Date.now() + 8000;
  while (Date.now() < deadline) {
    if (await fn()) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error("Időtúllépés");
}
async function main() {
  server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  const base = "http://127.0.0.1:" + server.address().port;
  let cookie = "";
  async function call(url, method = "GET", body) {
    const res = await fetch(base + url, {
      method,
      headers: {
        ...(cookie ? { Cookie: cookie } : {}),
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const set = res.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0];
    return { status: res.status, json: await res.json() };
  }
  const email = "gallery-" + crypto.randomUUID() + "@example.com";
  let result = await call("/api/regisztracio", "POST", {
    nev: "Galéria Teszt",
    email,
    jelszo: "Teszt12345!",
  });
  userId = result.json.data.id;
  await sql("UPDATE felhasznalok SET szerep='admin' WHERE id=?", [userId]);
  await call("/api/bejelentkezes", "POST", { email, jelszo: "Teszt12345!" });
  for (const table of ["ingatlanok", "autok", "ruhak", "ekszerek"]) {
    const images = [1, 2, 3].map(
      (n) => "https://pictures.example.com/" + table + "-" + n + ".jpg",
    );
    const asset = {
      nev: "Galéria teszt " + table,
      kategoria: "essential",
      ar: 12345,
      leiras: "Többképes teszt",
      kep: images[0],
      aktiv: 1,
      kepek: images,
      ...(table === "ingatlanok" ? { helyszin: "TESZT", ferohely: 2 } : {}),
    };
    result = await call("/api/kezelo/" + table, "POST", asset);
    check(result.status === 201, "Többképes " + table + " menthető");
    const id = result.json.data.id;
    created.push({ table, id, images });
    result = await call("/api/kezelo/" + table + "/" + id);
    check(
      JSON.stringify(result.json.data.kepek) === JSON.stringify(images),
      "Három kép és sorrend visszaolvasható: " + table,
    );
    const rows = await sql("SELECT kepek_json FROM " + table + " WHERE id=?", [
      id,
    ]);
    check(
      JSON.parse(rows[0].kepek_json).length === 3,
      "Mindhárom link ténylegesen MySQL-ben: " + table,
    );
    result = await call("/api/kezelo/" + table + "/" + id, "PATCH", {
      ar: 23456,
    });
    check(
      result.status === 200 && result.json.data.kepek.length === 3,
      "Ármódosítás megőrzi a galériát: " + table,
    );
    result = await call("/api/kezelo/" + table + "/" + id, "PATCH", {
      kepek: [images[0], images[2], images[1], images[2]],
    });
    check(
      result.status === 200 &&
        result.json.data.kepek.join("|") ===
          [images[0], images[2], images[1]].join("|"),
      "Képsorrend és ismétlődések kezelése: " + table,
    );
    result = await call("/api/kezelo/" + table + "/" + id, "PATCH", {
      kepek: [images[0], "javascript:alert(1)"],
    });
    check(
      result.status === 400,
      "Hibás képlinkkel nincs részleges mentés: " + table,
    );
  }
  const auto = created.find((r) => r.table === "autok");
  result = await call("/api/kezelo/autok/" + auto.id, "PATCH", {
    kepek: Array.from(
      { length: 21 },
      (_, i) => "https://pictures.example.com/" + i + ".jpg",
    ),
  });
  check(result.status === 400, "Húsznál több kép elutasítva");
  result = await call("/api/kezelo/autok/" + auto.id, "PATCH", {
    kepek: "nem-tomb",
  });
  check(result.status === 400, "Hibás galériatípus elutasítva");
  result = await call("/api/katalogus");
  check(
    result.json.data.tetelek
      .filter((t) =>
        created.some(
          (c) =>
            c.id === t.id &&
            {
              ingatlanok: "stay",
              autok: "car",
              ruhak: "style",
              ekszerek: "jewel",
            }[c.table] === t.tipus,
        ),
      )
      .every((t) => t.kepek.length === 3),
    "Nyilvános katalógus JSON tömbben tartalmazza a galériákat",
  );
  async function page(file) {
    const jar = new CookieJar();
    jar.setCookieSync(cookie, base);
    const errors = [];
    const vc = new VirtualConsole();
    vc.on("jsdomError", (e) => errors.push(e));
    class Local extends ResourceLoader {
      fetch(url, options) {
        return url.startsWith(base) ? super.fetch(url, options) : null;
      }
    }
    const dom = new JSDOM(
      fs.readFileSync(
        path.join(__dirname, "../public", file.split("?")[0]),
        "utf8",
      ),
      {
        url: base + "/" + file,
        runScripts: "dangerously",
        resources: new Local(),
        virtualConsole: vc,
        cookieJar: jar,
        beforeParse(w) {
          w.fetch = (url, opts = {}) =>
            fetch(new URL(url, base), {
              ...opts,
              headers: { ...opts.headers, Cookie: cookie },
            });
          w.HTMLDialogElement.prototype.showModal = function () {
            this.open = true;
          };
          w.HTMLDialogElement.prototype.close = function () {
            this.open = false;
          };
          w.confirm = () => true;
        },
      },
    );
    windows.push(dom.window);
    return { window: dom.window, errors };
  }
  let view = await page("osszeallito.html");
  await waitFor(
    () => view.window.document.querySelectorAll(".option").length === 52,
  );
  check(
    view.errors.length === 0,
    "Összeállító galériás scriptjei hibamentesek",
  );
  view.window.document
    .querySelector('[data-open-gallery=car][data-item-id="' + auto.id + '"]')
    .click();
  let root = view.window.document.querySelector("#dialog [data-gallery]");
  check(
    root && root.querySelectorAll("[data-gallery-index]").length === 3,
    "Autógaléria három bélyegképpel megnyílik",
  );
  root.querySelector(".gallery-next").click();
  check(
    root.dataset.index === "1" &&
      root.querySelector(".gallery-main").src === auto.images[2],
    "Következő kép gomb működik",
  );
  root.querySelector('[data-gallery-index="2"]').click();
  check(
    root.dataset.index === "2" &&
      root.querySelector(".gallery-main").src === auto.images[1],
    "Bélyegképes képválasztás",
  );
  root.querySelector(".gallery-next").click();
  check(root.dataset.index === "0", "Galéria körbelapozás");
  root
    .querySelector(".gallery-next")
    .dispatchEvent(
      new view.window.KeyboardEvent("keydown", {
        key: "ArrowLeft",
        bubbles: true,
      }),
    );
  check(root.dataset.index === "2", "Billentyűzetes lapozás");
  result = await call("/api/kezelo/autok/" + auto.id, "PATCH", { kepek: [auto.images[1]] });
  check(result.json.data.kepek.length === 2, "Asztali admin által használt galéria API módosít");
  result = await call("/api/kezelo/autok/" + auto.id, "PATCH", { kepek: [] });
  check(
    result.json.data.kepek.length === 1,
    "Üres extralista megtartja a borítót",
  );
  check(
    view.errors.length === 0,
    "Frontend galéria JavaScript-hiba nélkül",
  );
  console.log("GALÉRIA: " + checks + " sikeres API, MySQL és DOM ellenőrzés.");
}
main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    windows.forEach((w) => w.close());
    try {
      for (const row of created)
        await sql("DELETE FROM " + row.table + " WHERE id=?", [row.id]);
      if (userId) await sql("DELETE FROM felhasznalok WHERE id=?", [userId]);
    } catch (e) {
      console.error(e);
      process.exitCode = 1;
    }
    if (server) await new Promise((r) => server.close(r));
    db.end();
  });
