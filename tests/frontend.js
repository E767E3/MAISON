const { JSDOM, ResourceLoader, VirtualConsole, CookieJar } = require("jsdom");
const fs = require("fs");
const path = require("path");
const assert = require("node:assert/strict");
const { app, db } = require("../server");
let server;
const windows = [];
let checks = 0;
function check(value, message) {
  assert.ok(value, message);
  checks++;
  console.log("OK: " + message);
}
async function waitFor(test) {
  const limit = Date.now() + 8000;
  while (Date.now() < limit) {
    if (test()) return;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error("DOM ellenőrzési időtúllépés");
}
async function main() {
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const base = "http://127.0.0.1:" + server.address().port;
  async function page(file) {
    const jar = new CookieJar();
    const errors = [];
    const virtual = new VirtualConsole();
    virtual.on("jsdomError", (err) => errors.push(err));
    class LocalResources extends ResourceLoader {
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
        resources: new LocalResources(),
        virtualConsole: virtual,
        cookieJar: jar,
        beforeParse(window) {
          window.fetch = async function (url, options = {}) {
            const full = new URL(url, window.location.href).href;
            const cookie = jar.getCookieStringSync(full);
            const result = await fetch(full, {
              ...options,
              headers: {
                ...options.headers,
                ...(cookie ? { Cookie: cookie } : {}),
              },
            });
            const set = result.headers.get("set-cookie");
            if (set) jar.setCookieSync(set, full);
            return result;
          };
          // A jsdom nem rajzol natív dialogot; csak az alkalmazás DOM-logikáját ellenőrizzük.
          window.HTMLDialogElement.prototype.showModal = function () {
            this.setAttribute("open", "");
          };
          window.HTMLDialogElement.prototype.close = function () {
            this.removeAttribute("open");
          };
        },
      },
    );
    windows.push(dom.window);
    // A teljes oldalbetöltést is megvárjuk: a késői erőforrás-callback nem futhat bezárt jsdom ablakon.
    await waitFor(() => dom.window.document.readyState === "complete");
    await waitFor(
      () =>
        dom.window.document.querySelector("#main h1") &&
        !dom.window.document.body.textContent.includes(
          "Kínálat betöltése az adatbázisból",
        ),
    );
    check(errors.length === 0, file + " scriptjei hiba nélkül betöltődnek");
    return dom.window;
  }
  let window = await page("index.html");
  check(
    window.document.querySelectorAll(".package-card").length === 3,
    "Főoldali adatbázisos ajánlók",
  );
  const initialTheme = window.document.documentElement.dataset.theme;
  window.document.querySelector(".theme").click();
  check(
    window.document.documentElement.dataset.theme !== initialTheme &&
      window.localStorage.getItem('maison-theme') === window.document.documentElement.dataset.theme,
    "Témaváltás",
  );
  window = await page("csomagok.html");
  await waitFor(
    () => window.document.querySelectorAll(".package-card").length === 12,
  );
  check(true, "12 csomag megjelenik");
  window.document.querySelector("[data-filter=prive]").click();
  await waitFor(
    () => window.document.querySelectorAll(".package-card").length === 4,
  );
  check(true, "Kategóriagomb valódi API-val szűr");
  window = await page("csomag.html?id=city");
  check(
    window.document.querySelector("h1").textContent === "The City Escape",
    "Csomagrészletező név",
  );
  const arrival = new Date();
  arrival.setDate(arrival.getDate() + 7);
  window.document.getElementById("detail-date").value = arrival
    .toISOString()
    .slice(0, 10);
  window.document.getElementById("detail-date").dispatchEvent(new window.Event("change", {bubbles:true}));
  window.document.querySelectorAll("[data-guest-gender]").forEach((el,i)=>{el.value=i%2 ? "no" : "ferfi";el.dispatchEvent(new window.Event("change",{bubbles:true}));});
  window.document.querySelectorAll("[data-guest-clothes],[data-guest-jewel]").forEach(el=>{el.selectedIndex=1;el.dispatchEvent(new window.Event("change",{bubbles:true}));});
  window.document.querySelector("[data-book]").click();
  await waitFor(() => window.document.getElementById("request-form"));
  check(
    window.document.getElementById("dialog").textContent.includes(window.eval("money(journeyTotal('detail'))")),
    "Szerveres árösszesítő párbeszéd",
  );
  window = await page("osszeallito.html?base=royal");
  check(
    window.document.querySelectorAll(".option").length === 72,
    "72 adatbázisos választókártya",
  );
  for (const key of ["stay", "car", "style", "jewel"]) {
    const radio = window.document.querySelector(
      "input[name=" + key + "]:checked",
    );
    check(
      window.eval("CUSTOM")[key][Number(radio.value)].id === 12,
      "Csomag pontos tétel-előbeállítása: " + key,
    );
  }
  window.document.getElementById("reset-config").click();
  check(
    window.document.getElementById("config-price").textContent.includes(window.eval("money(configTotal().total)")),
    "Alapösszeállító árösszesítés",
  );
  window = await page("osszeallito.html");
  const people = [...window.document.querySelectorAll("[data-guest-gender]")];
  check(people.length === 2 && people.every(el => el.required && !el.checkValidity()), "Vendégenként kötelező férfi/nő választás, üres alapérték");
  check(people.every(el => [...el.options].map(o=>o.value).join(',') === ',no,ferfi'), "Pontosan nő és férfi választható");
  people[0].value = 'ferfi'; people[1].value = 'no';
  const guestCount=window.document.getElementById('custom-guests');guestCount.value=1;guestCount.dispatchEvent(new window.Event('change',{bubbles:true}));
  check(window.document.querySelector('[data-guest-gender]').value==='ferfi', "Vendégszám változásakor a megmaradó választás nem vész el");
  window.document.querySelector('[data-guest-gender]').value='';
  const genderFilter=window.document.querySelector('[data-wardrobe-gender="style"]');genderFilter.value='no';genderFilter.dispatchEvent(new window.Event('change',{bubbles:true}));
  const shown=[...window.document.querySelectorAll('[data-collection="style"] .option-with-gallery')].filter(el=>!el.hidden);
  check(shown.length>0 && shown.every(el=>['no','uniszex'].includes(el.dataset.gender)), "Női ruhaszűrő kizárja a férfikollekciókat");
  const search=window.document.querySelector('[data-wardrobe-search="jewel"]');search.value='biztosan-nincs-ilyen';search.dispatchEvent(new window.Event('input',{bubbles:true}));
  await waitFor(()=>window.document.querySelector('[data-wardrobe-count="jewel"]').textContent.includes('Nincs találat'));
  check(true,"Ékszerkereső üres találati visszajelzése");
  window.eval('showToast("<img src=x onerror=alert(1)>");showToast("kettő");showToast("három");showToast("négy");');
  check(window.document.querySelectorAll('#toastContainer .app-toast').length===3 && !window.document.querySelector('#toastContainer img'), "Legfeljebb három biztonságos szöveges értesítés");
  window = await page("regisztracio.html");
  check(
    !window.document.body.textContent.includes(
      "A belépés és a regisztráció még nem aktív",
    ),
    "Regisztráció már nem régi demó",
  );
  const pass = window.document.getElementById("account-password");
  const confirm = window.document.getElementById("account-confirm");
  pass.value = "Teszt1234";
  confirm.value = "Masik1234";
  confirm.dispatchEvent(new window.Event("input", { bubbles: true }));
  check(confirm.validity.customError, "Eltérő jelszó hiba");
  confirm.value = pass.value;
  confirm.dispatchEvent(new window.Event("input", { bubbles: true }));
  check(confirm.validity.valid, "Egyező jelszó elfogadva");
  window.document.querySelector("[data-password]").click();
  check(pass.type === "text", "Jelszó megjelenítése");
  for (const file of [
    "bejelentkezes.html",
    "kedvencek.html",
    "rolunk.html",
    "fiok.html",
    "kosar.html",
    "penztar.html",
  ])
    await page(file);
  console.log(
    "\nDOM TESZT SIKERES: " +
      checks +
      " ellenőrzés (nem vizuális böngészőteszt).",
  );
}
main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    windows.forEach((w) => w.close());
    if (server) await new Promise((resolve) => server.close(resolve));
    db.end();
  });
