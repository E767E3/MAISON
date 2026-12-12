// A tanult apiCall és showStatus minta, hálózati hibakezeléssel kiegészítve.
async function apiCall(url, options = {}) {
  try {
    const res = await fetch(url, { credentials: "same-origin", ...options });
    const json = await res.json().catch(() => ({}));
    return { status: res.status, ok: res.ok, json };
  } catch (error) {
    return {
      status: 0,
      ok: false,
      json: {
        error:
          "Nem érhető el a szerver. Indítsd el: npm start, majd nyisd meg a http://localhost:3000 címet.",
      },
    };
  }
}

function escapeHtml(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );
}

function showStatus(elId, success, message) {
  const el = document.getElementById(elId);
  if (!el) return;
  el.className = "status-box " + (success ? "ok" : "err");
  el.setAttribute("role", success ? "status" : "alert");
  el.textContent = message;
}

let PACKAGES = [];
let TIERS = {};
let CUSTOM = { stay: [], car: [], style: [], jewel: [] };
let currentUser = null;
let MEDIA = {};
let TRAVEL_FEES = { nincs: 0, transzfer: 25000, repteri_auto: 35000 };

function imageUrl(value) {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol)
      ? escapeHtml(url.href)
      : "";
  } catch (error) {
    return "";
  }
}

function normalizePackage(p) {
  return {
    id: p.slug,
    dbId: p.id,
    name: escapeHtml(p.nev),
    location: escapeHtml(p.helyszin),
    tier: p.kategoria,
    price: Number(p.ar),
    image: imageUrl(p.kep),
    images: p.kepek || [p.kep],
    stay: escapeHtml(p.ingatlan_nev),
    car: escapeHtml(p.auto_nev),
    style: escapeHtml(p.ruha_nev),
    jewel: escapeHtml(p.ekszer_nev),
    guests: p.ferohely,
    tag: escapeHtml(p.cimke),
    description: escapeHtml(p.leiras),
    itemIds: {
      stay: p.ingatlan_id,
      car: p.auto_id,
      style: p.ruha_id,
      jewel: p.ekszer_id,
    },
  };
}

function applyCatalog(data) {
  if(window.registerMaisonTranslations) for(const row of [...data.tetelek,...data.csomagok]) if(row.leiras && row.leiras_en) window.registerMaisonTranslations(row.leiras,row.leiras_en);
  TRAVEL_FEES = data.utazasi_dijak || TRAVEL_FEES;
  const image = (type, id) =>
    imageUrl(
      (
        data.tetelek.find((t) => t.tipus === type && t.id === id) ||
        data.tetelek.find((t) => t.tipus === type) ||
        {}
      ).kep,
    );
  MEDIA = {
    hero: image("stay", 1),
    villa: image("stay", 5),
    penthouse: image("stay", 9),
    loft: image("stay", 2),
    car: image("car", 1),
    style: image("style", 5),
    watch: image("jewel", 6),
  };
  PACKAGES = data.csomagok.map(normalizePackage);
  TIERS = {};
  data.kategoriak.forEach((k) => {
    TIERS[k.kod] = {
      name: escapeHtml(k.nev),
      label: escapeHtml(k.cimke),
      text: escapeHtml(k.leiras),
      from: Number(k.ar_tol || 0),
    };
  });
  CUSTOM = { stay: [], car: [], style: [], jewel: [] };
  data.tetelek.forEach((t) => {
    CUSTOM[t.tipus].push({
      id: t.id,
      name: escapeHtml(t.nev),
      price: Number(t.ar),
      image: imageUrl(t.kep),
      images: t.kepek || [t.kep],
      tier: t.kategoria,
      gender: t.nem || "uniszex",
      description: escapeHtml(t.leiras),
      capacity: Number(t.ferohely),
      amenities: ["medence","terasz","garazs"].filter(k=>Number(t[k])===1),
    });
  });
  for (const key of Object.keys(CUSTOM))
    CUSTOM[key].sort((a, b) => a.price - b.price || a.id - b.id);
}

async function refreshUser() {
  const result = await apiCall("/api/fiok");
  currentUser = result.ok ? result.json.data : null;
  if (currentUser) {
    const saved = await apiCall("/api/kedvencek");
    favorites = saved.ok ? saved.json.data : [];
  } else {
    favorites = read("maison-guest-favorites", []);
    if (!Array.isArray(favorites)) favorites = [];
  }
}

function selectionBody(customMode, p) {
  if (!customMode)
    return {
      csomag_id: p.dbId,
      ...selectedOptions("detail"),
      erkezes: document.getElementById("detail-date").value,
      ejszakak: Number(document.getElementById("detail-days").value),
    };
  return {
    ...selectedOptions("custom"),
    ingatlan_id: CUSTOM.stay[config.stay].id,
    auto_id: CUSTOM.car[config.car].id,
    ruha_id: CUSTOM.style[config.style].id,
    ekszer_id: CUSTOM.jewel[config.jewel].id,
    erkezes: document.getElementById("custom-date").value,
    ejszakak: Number(document.getElementById("custom-days").value),
  };
}

async function initApp() {
  document.getElementById("main").innerHTML = renderSkeletons();
  const result = await apiCall("/api/katalogus");
  if (!result.ok) {
    header();
    footer();
    document.getElementById("main").innerHTML =
      '<section class="container empty"><h1>A kínálat most nem érhető el.</h1><p>' +
      escapeHtml(result.json.error || "Szerverhiba.") +
      '</p><p>Indítsd el a XAMPP MySQL-t, importáld a database/maison.sql fájlt, majd futtasd: npm start.</p><button class="btn btn-gold" id="retry-load">Újrapróbálom</button></section>';
    return;
  }
  applyCatalog(result.json.data);
  if (Object.values(CUSTOM).some((group) => !group.length)) {
    document.getElementById("main").innerHTML =
      '<section class="container empty"><h1>A kínálat hiányos.</h1><p>Legalább egy aktív ingatlan, autó, ruhatár és ékszerszett szükséges. Ellenőrizd az adatbázist.</p></section>';
    return;
  }
  for (const key of Object.keys(CUSTOM))
    if (!Number.isInteger(config[key]) || !CUSTOM[key][config[key]])
      config[key] = 0;
  config.days = Math.max(1, Math.min(14, Math.trunc(Number(config.days) || 2)));
  await refreshUser();
  await render();
  if (route() === "fiok.html") {
    loadMyRequests();
    loadMyOrders();
  }
  if (["kosar.html", "penztar.html"].includes(route())) loadCart();
  refreshCartBadge();
}

async function loadMyRequests() {
  if (!currentUser || !document.getElementById("my-requests")) return;
  const result = await apiCall("/api/erdeklodesek");
  const el = document.getElementById("my-requests");
  if (!result.ok) {
    el.textContent = result.json.error || "Nem sikerült betölteni.";
    return;
  }
  if (!result.json.data.length) {
    el.innerHTML = "<p>Még nincs ehhez a fiókhoz mentett érdeklődésed.</p>";
    return;
  }
  el.innerHTML = result.json.data
    .map((r) => {
      let items = [];
      try {
        items =
          typeof r.tetelek_json === "string"
            ? JSON.parse(r.tetelek_json)
            : r.tetelek_json;
      } catch (error) {
        items = [];
      }
      return (
        '<article class="request-record"><span class="eyebrow">ÉRDEKLŐDÉS #' +
        r.id +
        " · " +
        escapeHtml(r.allapot) +
        "</span><h3>" +
        escapeHtml(items[0] || "MAISON-élmény") +
        "</h3><p>" +
        escapeHtml(r.erkezes) +
        " · " +
        r.ejszakak +
        " éj · " +
        money(r.osszeg) +
        "</p><p>" +
        items.map(escapeHtml).join(" · ") +
        "</p></article>"
      );
    })
    .join("");
}
