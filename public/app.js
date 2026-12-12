const $ = (s, r = document) => r.querySelector(s);
const money = (n) =>
  new Intl.NumberFormat(window.maisonLanguage === "en" ? "en-GB" : "hu-HU", {
    style: "currency",
    currency: "HUF",
    maximumFractionDigits: 0,
  }).format(n);
const icons = {
  cart: '<path d="M2 3h3l3 13h11l3-9H6M9 21h.01M18 21h.01"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  heart:
    '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
  home: '<path d="m3 10 9-7 9 7v11h-6v-7H9v7H3Z"/>',
  car: '<path d="m4 10 2-6h12l2 6M3 10h18v8H3Zm2 8v3m14-3v3M6 14h2m8 0h2"/>',
  style: '<path d="m8 3-6 4 3 5 3-2v11h8V10l3 2 3-5-6-4c0 4-8 4-8 0Z"/>',
  gem: '<path d="m3 8 4-5h10l4 5-9 13ZM3 8h18M7 3l5 18 5-18"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  moon: '<path d="M20 14a8.5 8.5 0 0 1-10-10 8.5 8.5 0 1 0 10 10Z"/>',
};
const icon = (n) =>
  `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[n] || icons.gem}</svg>`;
const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};
const save = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
};
let favorites = [];
let config = read("maison-config-v2", {
  stay: 0,
  car: 0,
  style: 0,
  jewel: 0,
  days: 2,
});
if (!config || typeof config !== "object" || Array.isArray(config))
  config = { stay: 0, car: 0, style: 0, jewel: 0, days: 2 };

config.days = Math.min(14, Math.max(1, Number(config.days) || 2));
let listRequest = 0;
let filter = { tier: "all", location: "all", sort: "featured" };
const route = () => location.pathname.split("/").pop() || "index.html";
function header() {
  const p = route();
  $("#header").innerHTML =
    `<a class="brand" href="index.html" aria-label="MAISON főoldal">MAISON<span>CURATED LIVING</span></a><nav id="nav" aria-label="Fő navigáció"><a class="${p === "index.html" ? "active" : ""}" href="index.html">Főoldal</a><a class="${p === "csomagok.html" ? "active" : ""}" href="csomagok.html">Élménycsomagok</a><a class="${p === "osszeallito.html" ? "active" : ""}" href="osszeallito.html">Saját élmény</a><a class="${p === "rolunk.html" ? "active" : ""}" href="rolunk.html">Rólunk</a><a href="ajanlo.html" class="${p === "ajanlo.html" ? "active" : ""}">Élményajánló</a><a class="${p === "kapcsolat.html" ? "active" : ""}" href="kapcsolat.html">Kapcsolat</a></nav><div class="nav-actions"><button class="icon-btn theme" aria-label="Váltás világos témára">${icon("sun")}</button><a class="icon-btn cart-link" href="kosar.html" aria-label="Kosaram">${icon("cart")}<span id="cart-count"></span></a><a class="icon-btn favorite-link" href="kedvencek.html" aria-label="Kedvenceim">${icon("heart")}<span id="fav-count">${favorites.length || ""}</span></a><a href="${currentUser ? "fiok.html" : "bejelentkezes.html"}" class="account-nav ${["bejelentkezes.html", "regisztracio.html", "fiok.html"].includes(p) ? "active" : ""}" aria-label="Bejelentkezés">${icon("user")}<span>${currentUser ? "Fiókom" : "Bejelentkezés"}</span></a><button class="icon-btn mobile-menu" aria-label="Menü megnyitása" aria-expanded="false">${icon("menu")}</button></div>`;
  updateThemeLabel();
}
function footer() {
  $("#footer").innerHTML =
    `<div class="footer-top"><div><a class="brand" href="index.html">MAISON<span>CURATED LIVING</span></a><p>Nem csak egy hely. Nem csak egy autó.<br>Egy életérzés, ami hozzád illik.</p></div><div><span class="eyebrow">FEDEZD FEL</span><a href="csomagok.html">Élménycsomagok</a><a href="osszeallito.html">Saját élmény összeállítása</a><a href="kedvencek.html">Kedvenceim</a></div><div><span class="eyebrow">A MAISON VILÁGA</span><a href="rolunk.html">A koncepció</a><a href="rolunk.html#gyik">Gyakori kérdések</a><a href="kapcsolat.html">Kapcsolat és üzenetküldés</a></div><div class="footer-note"><span class="eyebrow">A SAJÁT RITMUSODBAN.</span><p>Megérkezni valahová.<br>És egy kicsit önmagadhoz is.</p></div></div><div class="footer-bottom"><span>© ${new Date().getFullYear()} MAISON · Helyi adatbázisos projekt</span><span>Illusztratív kínálat. Az érdeklődés adatbázisba kerül, nem foglalás.</span><button class="text-button" data-privacy>Adatkezelés</button></div>`;
}
function card(p) {
  return `<article class="package-card"><div class="card-image"><a href="csomag.html?id=${p.id}"><img src="${p.image}" alt="${p.stay}" loading="lazy"></a><span class="tier-badge">${TIERS[p.tier].name}</span><button class="heart ${favorites.includes(p.id) ? "saved" : ""}" data-favorite="${p.id}" aria-label="${favorites.includes(p.id) ? "Eltávolítás a kedvencekből" : "Mentés a kedvencek közé"}" aria-pressed="${favorites.includes(p.id)}">${icon("heart")}</button></div><div class="card-body"><span class="eyebrow">${p.location} · ${p.guests} FŐRE</span><a href="csomag.html?id=${p.id}"><h3>${p.name}</h3></a><p>${p.stay}</p><div class="card-spec">${icon("car")}<span>${p.car}</span></div><div class="card-spec">${icon("style")}<span>${p.style}</span></div><button class="compare-button" data-compare="${p.id}" type="button">Összehasonlítom</button><div class="card-bottom"><div><strong>${money(p.price)}</strong><span> / éj · teljes csomag</span></div><a class="detail-link" href="csomag.html?id=${p.id}">Részletek</a></div></div></article>`;
}
function home() {
  return `<section class="atelier-hero"><div class="atelier-hero-copy"><span class="eyebrow">MAISON · AZ ÉLET SZEBB OLDALA</span><h1>Egy kis luxus.<br><em>Egészen otthon.</em></h1><p>Kivételes terek, ikonikus autók és hozzád illő stílus. Egy gondosan összeállított élmény, amit a saját ritmusodban élhetsz meg.</p><div class="hero-buttons"><a class="btn btn-gold" href="csomagok.html">Felfedezem az élményeket <span aria-hidden="true">↗</span></a><a class="atelier-text-link" href="osszeallito.html">A sajátomra formálom</a></div><div class="atelier-signature"><span class="atelier-monogram" aria-hidden="true">M</span><span>Megérkezni. Kikapcsolni. Önmagadnak lenni.<small>STAY · DRIVE · STYLE</small></span></div></div><div class="atelier-visual"><img class="atelier-main-photo" src="${MEDIA.hero}" alt="Tágas, otthonos apartman természetes fényekkel" fetchpriority="high"><div class="atelier-photo-label"><span>THE MAISON COLLECTION</span><strong>Terek az emlékeidnek.</strong></div><a class="atelier-drive" href="osszeallito.html"><img src="${MEDIA.car}" alt="Sportautó a személyes élményedhez"><span>Az utazás is élmény.<small>Válaszd hozzá a saját stílusod ↗</small></span></a><span class="atelier-seal" aria-hidden="true">CURATED<br><i>by</i> MAISON</span></div></section><div class="atelier-ribbon" aria-label="A MAISON négy világa"><span>Válogatott otthonok</span><i>✧</i><span>Ikonikus autók</span><i>✧</i><span>Személyes stílus</span><i>✧</i><span>Apró részletek, teljes élmény</span></div><section class="search-strip container" aria-label="Csomagkereső"><label>HOVÁ VÁGYSZ?<select id="home-location"><option value="all">Bárhová, ahol jó lenni</option value="BUDAPEST">Budapest</option value="BALATONFÜRED">Balatonfüred</option value="ETYEK">Etyek</option></select></label><label>AZ ÉLMÉNY SZINTJE<select id="home-tier"><option value="all">Találd meg a sajátod</option value="essential">Essential</option><option value="signature">Signature</option><option value="prive">Privé</option></select></label><div class="search-copy">Apartman + autó + stílus<br><span>Egy gondosan válogatott élmény.</span></div><button class="btn btn-gold" id="home-search">Élmények keresése</button></section><section class="intro container"><span class="eyebrow">TÖBB, MINT EGY HÉTVÉGE</span><h2>Az élet jó dolgai.<br><em>Végre egy helyen.</em></h2><p>Egy otthon, amiben szívesen ébredsz. Egy autó, amiért megéri elindulni. Egy megjelenés, amiben önmagad lehetsz. Mi összeválogattuk. Neked csak meg kell élned.</p></section><section class="container selection"><div class="section-head"><div><span class="eyebrow">KURÁLT ÉLMÉNYEK</span><h2>A következő <em>kedvenc emléked.</em></h2></div><a class="underlined" href="csomagok.html">Az összes csomag</a></div><div class="cards">${[
    "signature",
    "essential",
    "prive",
  ]
    .map((tier) => PACKAGES.find((p) => p.tier === tier))
    .filter(Boolean)
    .map(card)
    .join(
      "",
    )}</div></section><section class="worlds container"><div class="section-head"><div><span class="eyebrow">EGY CSOMAG. EGY TELJES VILÁG.</span><h2>Minden részlet <em>összeér.</em></h2></div><p>A kulcsoktól az utolsó kiegészítőig.<br>Mi gondolunk mindenre.</p></div><div class="world-grid">${[
    [
      "home",
      MEDIA.penthouse,
      "Terek, amik befogadnak.",
      "Válogatott apartmanok",
    ],
    ["car", MEDIA.car, "Az út is legyen élmény.", "Ikonikus sportautók"],
    [
      "style",
      MEDIA.style,
      "A stílusod. Új fejezetben.",
      "Ruhatár és kiegészítők",
    ],
    ["gem", MEDIA.watch, "Az utolsó simítás.", "Órák és ékszerek"],
  ]
    .map(
      ([i, img, title, sub]) =>
        `<a class="world" href="osszeallito.html"><img src="${img}" alt="${sub}" loading="lazy"><div>${icon(i)}<span>${sub}</span><h3>${title}</h3></div></a>`,
    )
    .join(
      "",
    )}</div></section><section class="tier-section"><div class="container"><div class="center"><span class="eyebrow">HÁROM SZINT. UGYANAZ A GONDOSSÁG.</span><h2>A luxusnak sok arca van.<br><em>Találd meg a tiédet.</em></h2></div><div class="tier-grid">${Object.entries(
    TIERS,
  )
    .map(
      ([key, t]) =>
        `<a class="tier ${key === "signature" ? "featured" : ""}" href="csomagok.html?tier=${key}"><span class="eyebrow">${t.label}</span><h3>${t.name}</h3><p>${t.text}</p><span class="tier-price">${money(t.from)}<small>-tól / éj</small></span><span class="tier-explore">A kollekció felfedezése</span></a>`,
    )
    .join(
      "",
    )}</div></div></section><section class="custom-banner container"><div><span class="eyebrow">EGYÉNI ELKÉPZELÉS. SZEMÉLYES ÉLMÉNY.</span><h2>Legyen minden<br><em>egy kicsit te.</em></h2><p>Másik autó? Másik hangulat? Válaszd ki a helyet, az autót és a hozzád illő részleteket. Az összeállító végig veled tart.</p><a class="btn btn-gold" href="osszeallito.html">Megalkotom a saját élményem</a></div><img src="${MEDIA.car}" alt="Porsche sportautó, a személyre szabott élmény része" loading="lazy"></section><section class="steps container"><span class="eyebrow">KÖNNYEDÉN, AZ ELSŐ PILLANATTÓL</span><h2>Te álmodsz. <em>Mi összeállítjuk.</em></h2><div>${[
    [
      "Válaszd ki az érzést.",
      "Találd meg a hozzád illő csomagot, vagy állítsd össze a sajátodat.",
    ],
    [
      "Tedd személyessé.",
      "Válassz időpontot, add meg az igényeidet, és nézd át a részleteket.",
    ],
    [
      "Érkezz meg. Otthon vagy.",
      "A koncepció szerint a kulcsok és a válogatott részletek már várnak.",
    ],
  ]
    .map(
      ([title, copy]) =>
        `<article>${icon("check")}<h3>${title}</h3><p>${copy}</p></article>`,
    )
    .join("")}</div></section>`;
}
function packages() {
  const q = new URLSearchParams(location.search);
  if (q.has("tier"))
    filter.tier = Object.hasOwn(TIERS, q.get("tier")) ? q.get("tier") : "all";
  if (q.has("location")) filter.location = q.get("location");
  return `<section class="page-heading container"><span class="eyebrow">A MAISON KOLLEKCIÓ</span><h1>Egy hétvége.<br><em>Ezer lehetőség.</em></h1><p>Apartman, sportautó, ruhatár és ékszerek. Találd meg azt a világot, amelyik a tiéd.</p></section><section class="container listing"><div class="filters"><div class="tabs" role="group" aria-label="Kategória">${[["all", "Minden élmény"], ...Object.entries(TIERS).map(([k, t]) => [k, t.name])].map(([k, n]) => `<button data-filter="${k}" class="${filter.tier === k ? "selected" : ""}" aria-pressed="${filter.tier === k}">${n}</button>`).join("")}</div><div class="select-filters"><label class="sr-only" for="location-filter">Helyszín</label><select id="location-filter"><option value="all">Összes helyszín</option>${["BUDAPEST", "BALATONFÜRED", "ETYEK"].map((v) => `<option ${filter.location === v ? "selected" : ""}>${v}</option>`).join("")}</select><label class="sr-only" for="sort-filter">Rendezés</label><select id="sort-filter"><option value="featured">Ajánlott sorrend</option value="asc">Ár: növekvő</option><option value="desc">Ár: csökkenő</option></select></div></div><p class="result-count" id="results-count"></p><div class="cards" id="package-results"></div><div class="soft-callout"><div><h3>Valami egészen másra vágysz?</h3><p>A saját élményedet te állíthatod össze.</p></div><a class="btn btn-outline" href="osszeallito.html">Saját csomag összeállítása</a></div></section>`;
}
async function updateResults() {
  const current = ++listRequest;
  document.getElementById("results-count").textContent =
    "Keresés az adatbázisban…";
  const params = new URLSearchParams({
    kategoria: filter.tier,
    helyszin: filter.location,
    sorrend: filter.sort,
    ...(typeof comfortSearchParams==="function"?comfortSearchParams():{}),
  });
  const target=document.getElementById("package-results");target.setAttribute("aria-busy","true");if(!target.children.length)target.innerHTML=comfortSkeletons();
  const result = await apiCall("/api/csomagok/kereses?" + params);
  if (current !== listRequest || !document.getElementById("package-results"))
    return;
  document.getElementById("package-results").setAttribute("aria-busy","false");
  if (!result.ok) {
    document.getElementById("results-count").textContent =
      result.json.error || "Betöltési hiba.";
    document.getElementById("package-results").innerHTML = "";
    return;
  }
  const list = result.json.data.map(normalizePackage);
  document.getElementById("results-count").textContent =
    list.length + " válogatott élmény";
  document.getElementById("package-results").innerHTML = list.length
    ? list.map(card).join("")
    : '<div class="empty"><h2>Itt most csend van.</h2><p>Ehhez a helyszínhez és szinthez nincs csomagunk.</p><button class="btn btn-gold" id="reset-filters">Összes csomag mutatása</button></div>';
  if(typeof updateFilterChips==="function")updateFilterChips();
}
function detail() {
  const p = PACKAGES.find(
    (p) => p.id === new URLSearchParams(location.search).get("id"),
  );
  if (!p)
    return `<section class="empty container"><h1>Ez az élmény nem található.</h1><a class="btn btn-gold" href="csomagok.html">Vissza a kollekcióhoz</a></section>`;
  return `<div class="container breadcrumb"><a href="csomagok.html">Élménycsomagok</a><span>/</span>${p.name}</div><section class="detail-hero container">${galleryMarkup(p.images, p.stay, "detail-stay")}<span class="tier-badge">${TIERS[p.tier].name}</span></section><section class="container detail-layout"><div><span class="eyebrow">${p.location} · ${p.tag}</span><h1>${p.name}</h1><p class="lead">${p.description}</p><h2>A csomag <em>részletei.</em></h2><div class="inclusions">${[
    ["home", "A hely, ahol otthon vagy", p.stay],
    ["car", "A vezetés élménye", p.car],
    ["style", "A hozzád illő megjelenés", p.style],
    ["gem", "A részletek varázsa", p.jewel],
  ]
    .map(
      ([i, t, v]) =>
        `<article>${icon(i)}<div><span class="eyebrow">${t}</span><h3>${v}</h3></div></article>`,
    )
    .join(
      "",
    )}</div>${componentGalleries(p)}<h2>Amit érdemes <em>tudnod.</em></h2><p>Az illusztratív napi díj az apartman, az autó és a megjelenéshez válogatott tárgyak bérlését tartalmazza, ${p.guests} vendégre. A ruhák és ékszerek is kölcsönzött tárgyak.</p><p>A későbbi szolgáltatásnál a kauciót, a biztosítást, a kilométerkeretet, az életkori feltételeket és az elérhetőséget a foglalás véglegesítése előtt kell meghatározni. Ezekhez ez a bemutató nem ígér feltételeket.</p><a class="underlined" href="rolunk.html#gyik">Gyakori kérdések</a></div><aside class="booking-panel"><span class="eyebrow">A TELJES ÉLMÉNY</span><h3>${money(p.price)} <small>/ éj</small></h3><p>${p.guests} fő · apartman, autó, ruhatár és ékszerek</p><label>Érkezés<input id="detail-date" value="${today()}" type="date" min="${today()}" required></label><label>Éjszakák száma<select id="detail-days">${[1, 2, 3, 4, 5, 7, 10, 14].map((n) => `<option value="${n}" ${n === 2 ? "selected" : ""}>${n} éjszaka</option>`).join("")}</select></label>${bookingFields("detail", p.guests)}<div class="price-line"><span>Teljes csomag + utazás</span><strong id="detail-total">${money(p.price * 2)}</strong></div><button class="btn btn-gold" data-cart="${p.id}">Kosárba teszem</button><button class="btn btn-outline" data-book="${p.id}">Érdeklődöm</button><a class="btn btn-outline" href="osszeallito.html?base=${p.id}">Személyre szabom</a><p class="fine-print">Érdeklődés mentése MySQL-be · nincs fizetés vagy végleges foglalás.</p></aside></section><section class="container selection"><div class="section-head"><h2>Más hangulat. <em>Ugyanaz a MAISON.</em></h2></div><div class="cards">${PACKAGES.filter(
    (x) => x.id !== p.id,
  )
    .slice(0, 3)
    .map(card)
    .join("")}</div></section>`;
}
function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function custom() {
  const base = PACKAGES.find(
    (p) => p.id === new URLSearchParams(location.search).get("base"),
  );
  if (base) {
    for (const k of ["stay", "car", "style", "jewel"]) {
      const index = CUSTOM[k].findIndex((item) => item.id === base.itemIds[k]);
      if (index >= 0) config[k] = index;
    }
    save("maison-config-v2", config);
  }
  return `<section class="page-heading container"><span class="eyebrow">MAISON, A TE ELKÉPZELÉSED SZERINT</span><h1>A részleteket<br><em>te választod.</em></h1><p>Alkoss egy saját világot. Négy választás, egy összetéveszthetetlen élmény.</p></section><section class="container custom-layout"><div>${[
    ["stay", "home", "Hol éreznéd otthon magad?"],
    ["car", "car", "Mivel indulnál útnak?"],
    ["style", "style", "Milyen hangulatban érkeznél?"],
    ["jewel", "gem", "Mi teszi teljessé a megjelenést?"],
  ]
    .map(
      ([key, i, title]) =>
        `<fieldset class="config-group"><legend>${icon(i)} ${title}</legend>${["style", "jewel"].includes(key) ? wardrobeFilters(key) : ""}<div class="options" data-collection="${key}">${CUSTOM[key].map((o, j) => `<div class="option-with-gallery" data-gender="${o.gender}" data-search="${o.name.toLocaleLowerCase('hu-HU')}"><label class="option"><input type="radio" name="${key}" value="${j}" ${config[key] === j ? "checked" : ""}><img src="${o.image}" alt="${o.name}" loading="lazy"><div><span class="option-check">${icon("check")}</span><h3>${o.name}</h3>${["style","jewel"].includes(key) ? `<small class="collection-label">${{ferfi:"FÉRFI",no:"NŐI",uniszex:"UNISZEX"}[o.gender]}</small>` : ""}<p>${money(o.price)} <small>/ éj</small></p></div></label><button type="button" class="item-gallery-button" data-open-gallery="${key}" data-item-id="${o.id}">Stílusgaléria (${o.images.length} fotó)</button></div>`).join("")}</div></fieldset>`,
    )
    .join(
      "",
    )}</div><aside class="booking-panel custom-summary"><span class="eyebrow">A SAJÁT MAISON-ÉLMÉNYED</span><h2>Minden <em>összeáll.</em></h2><div id="config-summary"></div><label>Érkezés<input id="custom-date" value="${today()}" type="date" min="${today()}" required></label><label>Éjszakák száma<input id="custom-days" type="number" min="1" max="14" step="1" value="${config.days}" required></label>${bookingFields("custom", CUSTOM.stay[config.stay].capacity)}<div id="config-price"></div><button class="btn btn-gold" id="custom-cart">Kosárba teszem</button><button class="btn btn-outline" id="custom-book">Érdeklődöm</button><button class="text-button reset-config" id="reset-config">Alapbeállítások visszaállítása</button><p class="fine-print">A személyre szabás díja a kiválasztott tételek 10%-a. Demoárak, kaució nélkül. Fizetés nem történik.</p></aside></section>`;
}
function configTotal() {
  const base = ["stay", "car", "style", "jewel"].reduce(
    (n, k) => n + CUSTOM[k][config[k]].price,
    0,
  ) + (typeof wardrobeDailyExtra === "function" ? wardrobeDailyExtra("custom") : 0);
  return {
    base,
    fee: Math.round(base * 0.1),
    total:
      (base + Math.round(base * 0.1)) * config.days +
      selectedTravelFee("custom"),
  };
}
function updateConfig() {
  const { base, fee, total } = configTotal();
  $("#config-summary").innerHTML = ["stay", "car", "style", "jewel"]
    .map(
      (k, i) =>
        `<div class="summary-item">${icon(["home", "car", "style", "gem"][i])}<span>${CUSTOM[k][config[k]].name}</span></div>`,
    )
    .join("");
  $("#config-price").innerHTML =
    `<div class="price-line"><span>Tételek / éj</span><span>${money(base)}</span></div><div class="price-line"><span>Személyre szabás (10%) / éj</span><span>${money(fee)}</span></div><div class="price-line"><span>Egyszeri reptéri szolgáltatás</span><span>${money(selectedTravelFee("custom"))}</span></div><div class="price-line total"><span>Összesen · ${config.days} éj</span><strong>${money(total)}</strong></div>`;
  save("maison-config-v2", config);
  if(typeof refreshComfortPrice==="function")refreshComfortPrice();
}
function favoritesPage() {
  return `<section class="page-heading container"><span class="eyebrow">A SZEMÉLYES VÁLOGATÁSOD</span><h1>Ami megérintett.<br><em>Ami rád vár.</em></h1><p>Mentsd el az élményeket, és térj vissza hozzájuk, amikor eljön az idő.</p></section><section class="container selection"><div class="cards" id="favorites-results">${favoriteContent()}</div></section>`;
}
function favoriteContent() {
  const list = PACKAGES.filter((p) => favorites.includes(p.id));
  return list.length
    ? list.map(card).join("")
    : `<div class="empty">${icon("heart")}<h2>A következő kedvenced még rád vár.</h2><p>A csomagok szív ikonjával ide mentheted, ami megtetszik.</p><a class="btn btn-gold" href="csomagok.html">Felfedezem az élményeket</a></div>`;
}
function about() {
  return `<section class="about-hero container"><div><span class="eyebrow">A MAISON VILÁGA</span><h1>A luxus egy érzés.<br><em>Az otthon is.</em></h1><p class="lead">A legjobb élményekben a kettő találkozik.</p><p>A MAISON koncepciója egy egyszerű gondolatból született: miért kellene külön megkeresned a tökéletes helyet, az álomautót és az alkalomhoz illő megjelenést?</p><p>Azért válogatjuk őket egy csomagba, hogy az egész összeérjen. Akár egy különleges hétvégére, egy ünnepre vagy csak önmagad kedvéért érkezel.</p><a class="btn btn-gold" href="csomagok.html">Találd meg a saját világod</a></div><img src="${MEDIA.hero}" alt="Otthonos luxusnappali természetes színekkel"></section><section class="container about-values"><article><h3>Otthonos elegancia.</h3><p>Természetes anyagok, meleg fények, személyes terek. Olyan helyek, ahol nem vendégnek érzed magad.</p></article><article><h3>Gondosan összeválogatva.</h3><p>Apartman, autó és stílus egy közös hangulat köré rendezve. Minden részlet ugyanazt a történetet meséli.</p></article><article><h3>A te élményed.</h3><p>Három kategória és egy szabadon variálható összeállító. A választás a személyiségedről szól.</p></article></section><section class="container maison-story"><div><span class="eyebrow">AMIVEL FOGLALKOZUNK</span><h2>Négy világ.<br><em>Egy személyes élmény.</em></h2></div><div><p>A MAISON egy olyan élménybérlési koncepció, amely a prémium apartmanokat, a sportautókat, a ruházatot és az ékszereket közös, harmonikus összeállításba rendezi. A célunk, hogy a pihenés, az utazás és a megjelenés ugyanannak az élménynek a része legyen.</p><p>Egy városi kikapcsolódás, egy tóparti hétvége vagy egy különleges alkalom más-más hangulatot kíván. Ezért kész csomagokat és szabadon alakítható saját összeállítást is bemutatunk. A kiválasztott darabokat béreled, a tartózkodás végén visszaadod.</p></div></section><section class="container maison-services">${[['home','Apartmanok és otthonok','Városi loftok, panorámás apartmanok és tágas villák. A férőhely és a tartózkodás hossza segít megtalálni a hozzád illő helyet.'],['car','Autók és megérkezés','Sportautók és prémium túraautók a kiválasztott csomaghoz. Megadhatod, hogy önállóan érkezel, reptéri transzfert kérsz, vagy a bérelt autót a repülőtéren vennéd át.'],['style','Ruhatár és személyes stílus','Férfi, női és uniszex összeállítások, képgalériákkal és keresővel. A választás egy alkalomhoz illő megjelenésről szól, a hétvégi kényelemtől az esti eleganciáig.'],['gem','Ékszerek és kiegészítők','Órák és ékszeres szettek, amelyek teljessé teszik a megjelenést. A stílusgalériák valós fotókból válogatott inspirációk.']].map(([i,t,d])=>`<article>${icon(i)}<h3>${t}</h3><p>${d}</p></article>`).join('')}</section><section class="container maison-story maison-story-panel"><div><span class="eyebrow">A TE RITMUSODBAN</span><h2>Válassz szintet.<br><em>Adj hozzá önmagadból.</em></h2></div><div><p>Az Essential a prémium belépőszint: igényes otthon, sportos autó és teljes megjelenés. A Signature különlegesebb tereket és hangsúlyosabb részleteket, a Privé a kínálat legexkluzívabb összeállításait mutatja be.</p><p>A Saját élmény oldalon külön dönthetsz a négy összetevőről, a vendégekről, az érkezésről és az éjszakák számáról. A személyre szabás 10%-os napi felárát, valamint az egyszeri reptéri díjat külön látod az összesítőben.</p><a class="btn btn-gold" href="osszeallito.html">Összeállítom a saját élményem ↗</a></div></section><section class="container maison-project-note"><span class="eyebrow">A PROJEKT MÖGÖTT</span><h3>Egy ötletből működő iskolai alkalmazás.</h3><p>A MAISON egy szoftverfejlesztői vizsgaprojekt. A weboldal, az adatbázis és az asztali adminprogram együtt mutatja be az élménybérlési koncepciót. A kínálat és az árak szemléltetők; a demó pénztár nem von le pénzt, és nem foglal valódi kapacitást. A Kapcsolat oldalon küldött üzenetet az adminisztrátor a helyi rendszerben olvashatja.</p><a class="underlined" href="kapcsolat.html">Kérdésed van? Írj nekünk!</a></section><section class="faq container" id="gyik"><span class="eyebrow">JÓ TUDNI, MIELŐTT MEGÉRKEZEL</span><h2>Kérdések. <em>Őszinte válaszok.</em></h2>${[
    [
      "Mit tartalmaz egy élménycsomag?",
      "A feltüntetett demoár az apartman, a sportautó, a ruházat, valamint az óra és ékszerek együttes bérlésére vonatkozik. A tárgyak kölcsönzöttek, a csomag végén visszaadandók.",
    ],
    [
      "Mitől prémium már az Essential is?",
      "Az Essential a kínálat belépőszintje, de designapartmant, sportautót és válogatott megjelenést tartalmaz. A Signature és Privé tágasabb tereket, magasabb kategóriájú autókat és exkluzívabb részleteket mutat be.",
    ],
    [
      "Lehet saját csomagot összeállítani?",
      "Igen. A Saját élmény oldalon külön választhatsz apartmant, autót, ruhatárat és kiegészítőket. A személyre szabás illusztratív díja 10%, amit az összesítő külön feltüntet.",
    ],
    [
      "Ez már működő foglalási szolgáltatás?",
      "Ez egy helyi, adatbázisos iskolai projekt. A kínálat, az árak és a helyszínek illusztratívak; a képek hangulatfotók, nem konkrét foglalható ingatlanok vagy garantált autók. Az érdeklődés a helyi MySQL adatbázisba kerül. Nem jelent végleges foglalást; e-mailt nem küldünk.",
    ],
    [
      "Mi a helyzet a kaucióval és a bérlési feltételekkel?",
      "Ezek még nincsenek meghatározva. A későbbi szolgáltatásnál a kauciót, a biztosítást, az autóhasználat feltételeit, a ruhaméreteket és a lemondást a szerződéskötés előtt kell tisztázni.",
    ],
    [
      "Mi történik az adataimmal a demóban?",
      "A téma és a vendégként mentett kedvencek helyiek. Belépve a kedvencek és az érdeklődések MySQL-be kerülnek. A képek az adatbázisban tárolt internetes linkekről töltődnek, a betűk külső forrásból érkezhetnek.",
    ],
  ]
    .map(
      ([q, a]) =>
        `<details><summary>${q}<span>+</span></summary><p>${a}</p></details>`,
    )
    .join("")}</section>`;
}
function updateThemeLabel() {
  const dark = document.documentElement.dataset.theme === "dark";
  const b = $(".theme");
  if (b) {
    b.innerHTML = icon(dark ? "sun" : "moon");
    b.setAttribute("aria-label", `Váltás ${dark ? "világos" : "sötét"} témára`);
  }
}
let toastTimer;
function toast(s) { showToast(s); }

function modal(html) {
  const d = $("#dialog");
  d.innerHTML = `<button class="icon-btn dialog-close" aria-label="Bezárás">${icon("close")}</button>${html}`;
  d.showModal();
}
async function openBooking(customMode = false, p) {
  const date = document.getElementById(
    customMode ? "custom-date" : "detail-date",
  );
  if (
    !date.reportValidity() ||
    !validateBookingFields(customMode ? "custom" : "detail")
  )
    return;
  const body = selectionBody(customMode, p);
  const quote = await apiCall("/api/arak", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!quote.ok) {
    toast(quote.json.error || "Nem sikerült az ár ellenőrzése.");
    return;
  }
  const data = quote.json.data;
  modal(
    '<span class="eyebrow">AZ ÉLMÉNYED RÉSZLETEI</span><h2>Jó helyen <em>jársz.</em></h2><div class="request-summary"><strong>' +
      escapeHtml(data.nev) +
      "</strong><p>" +
      data.tetelek.map(escapeHtml).join(" · ") +
      "</p><p>" +
      escapeHtml(data.erkezes) +
      " · " +
      data.ejszakak +
      " éj · " +
      data.opciok.vendegszam +
      " vendég · " +
      escapeHtml(travelLabel(data.opciok.utazas)) +
      "</p><strong>" +
      money(data.osszeg) +
      '</strong><p>MySQL-adatokból, szerveren ellenőrzött ár.</p></div><form id="request-form"><label>Neved<input name="name" autocomplete="name" required minlength="2" maxlength="80"></label><label>E-mail-címed<input name="email" type="email" autocomplete="email" required maxlength="150"></label><label>Üzenet<textarea name="message" rows="3" maxlength="1000"></textarea></label><label class="checkbox"><input type="checkbox" name="consent" required><span>Hozzájárulok a megadott tesztadatok mentéséhez a helyi adatbázisban. Ez érdeklődés, nem foglalás.</span></label><div id="request-status" aria-live="polite"></div><button class="btn btn-gold" type="submit">Érdeklődés mentése</button></form>',
  );
  const form = document.getElementById("request-form");
  if (currentUser) {
    form.elements.name.value = currentUser.nev;
    form.elements.email.value = currentUser.email;
  }
  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    const button = form.querySelector("[type=submit]");
    button.disabled = true;
    button.textContent = "Mentés…";
    const payload = {
      ...body,
      nev: form.elements.name.value.trim(),
      email: form.elements.email.value.trim(),
      uzenet: form.elements.message.value.trim(),
      elfogadva: form.elements.consent.checked,
    };
    const result = await apiCall("/api/erdeklodesek", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!result.ok) {
      showStatus(
        "request-status",
        false,
        result.json.error || "Nem sikerült menteni.",
      );
      button.disabled = false;
      button.textContent = "Újrapróbálom";
      return;
    }
    document.getElementById("dialog").close();
    modal(
      '<div class="success-icon">' +
        icon("check") +
        '</div><span class="eyebrow">ÉRDEKLŐDÉS MENTVE · #' +
        result.json.data.id +
        '</span><h2>Az élményed<br><em>összeállt.</em></h2><p>A kérés a helyi MySQL adatbázisba került. Végleges foglalás és fizetés nem történt, e-mailt nem küldtünk.</p><div class="request-summary"><strong>' +
        escapeHtml(data.nev) +
        "</strong><p>" +
        data.ejszakak +
        " éj · " +
        money(result.json.data.osszeg) +
        "</p></div>" +
        (currentUser
          ? '<a class="btn btn-gold" href="fiok.html">Saját érdeklődéseim</a>'
          : '<button class="btn btn-gold dialog-close">Rendben</button>'),
    );
  });
}

document.addEventListener("click", async (e) => {
  const b = e.target.closest("button,a");
  if (!b) return;
  if (b.matches(".theme")) {
    const theme =
      document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("maison-theme", theme);
    } catch {}
    updateThemeLabel();
  }
  if (b.matches(".mobile-menu")) {
    const open = $("#nav").classList.toggle("open");
    b.setAttribute("aria-expanded", open);
    b.setAttribute("aria-label", open ? "Menü bezárása" : "Menü megnyitása");
    b.innerHTML = icon(open ? "close" : "menu");
  }
  if (b.dataset.favorite) {
    const id = b.dataset.favorite;
    const added = !favorites.includes(id);
    b.disabled = true;
    if (currentUser) {
      const result = await apiCall(
        added ? "/api/kedvencek" : "/api/kedvencek/" + encodeURIComponent(id),
        added
          ? {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ slug: id }),
            }
          : { method: "DELETE" },
      );
      if (!result.ok) {
        toast(result.json.error || "Mentési hiba.");
        b.disabled = false;
        return;
      }
    }
    favorites = added ? [...favorites, id] : favorites.filter((x) => x !== id);
    if (!currentUser) save("maison-guest-favorites", favorites);
    document.querySelectorAll('[data-favorite="' + id + '"]').forEach((el) => {
      el.classList.toggle("saved", added);
      el.setAttribute("aria-pressed", String(added));
      el.setAttribute(
        "aria-label",
        added ? "Eltávolítás a kedvencekből" : "Mentés a kedvencek közé",
      );
      el.disabled = false;
    });
    document.getElementById("fav-count").textContent = favorites.length || "";
    if (document.getElementById("favorites-results"))
      document.getElementById("favorites-results").innerHTML =
        favoriteContent();
    toast(added ? "A kedvencet elmentettük." : "A kedvencet eltávolítottuk.");
  }
  if (b.matches("#home-search"))
    location.href = `csomagok.html?location=${encodeURIComponent($("#home-location").value)}&tier=${$("#home-tier").value}`;
  if (b.hasAttribute("data-filter")) {
    filter.tier = b.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach((el) => {
      el.classList.toggle("selected", el === b);
      el.setAttribute("aria-pressed", el === b);
    });
    updateResults();
  }
  if (b.matches("#reset-filters")) {
    if(typeof comfortExtraFilters!=="undefined")comfortExtraFilters={vendegek:1,medence:false,terasz:false,garazs:false};
    if(typeof availableSelection!=="undefined")availableSelection=null;
    filter = { tier: "all", location: "all", sort: "featured" };
    history.replaceState(null, "", "csomagok.html");
    render();
  }
  if (b.matches("#reset-config")) {
    config = { stay: 0, car: 0, style: 0, jewel: 0, days: 2 };
    history.replaceState(null, "", "osszeallito.html");
    save("maison-config-v2", config);
    render();
    toast("Az alapbeállításokat visszaállítottuk.");
  }
  if (b.dataset.book)
    openBooking(
      false,
      PACKAGES.find((p) => p.id === b.dataset.book),
    );
  if (b.matches("#custom-book")) {
    const n = $("#custom-days");
    if (n.reportValidity()) openBooking(true);
  }
  if (b.matches(".dialog-close")) $("#dialog").close();
  if (b.hasAttribute("data-contact"))
    modal(
      `<span class="eyebrow">SZEMÉLYES FIGYELEM</span><h2>Az elképzelésed<br><em>itt kezdődik.</em></h2><p>Válassz egy csomagot, vagy állítsd össze a saját élményed. A következő lépésben megadhatod az egyéni kívánságaidat.</p><p class="fine-print">Ez projektbemutató, élő ügyfélszolgálat még nincs.</p><a class="btn btn-gold" href="osszeallito.html">Saját élmény összeállítása</a>`,
    );
  if (b.hasAttribute("data-privacy"))
    modal(
      '<span class="eyebrow">A MAISON ADATKEZELÉSE</span><h2>Helyi projekt.<br><em>Valódi adatmentés.</em></h2><p>A regisztráció, belépés, a fiók kedvencei, az érdeklődések és a kapcsolatfelvételi üzenetek a helyi MySQL adatbázist használják. Az érdeklődés nem foglalás, e-mailt nem küldünk. A témát és a vendégkedvenceket a böngésző őrzi.</p><p>A jelszó sózott hashként tárolódik. A fejlesztői SQL-pillanatkép a fiókadataidat és a jelszólenyomatát is tartalmazhatja; az üzeneteid nem kerülnek ebbe az exportba. A képek internetes linkjeit az adatbázis tárolja, a képeket a böngésző külső tárhelyről tölti be. Használj tesztadatokat.</p>',
    );
  if (b.matches("#retry-load")) initApp();
  if (b.matches("#logout-button")) {
    const result = await apiCall("/api/kijelentkezes", { method: "POST" });
    if (!result.ok) {
      toast(result.json.error);
      return;
    }
    location.href = "bejelentkezes.html";
  }
});
document.addEventListener("change", (e) => {
  const el = e.target;
  if (el.id === "location-filter") {
    filter.location = el.value;
    updateResults();
  }
  if (el.id === "sort-filter") {
    filter.sort = el.value;
    updateResults();
  }
  if (el.matches(".option input")) {
    config[el.name] = Number(el.value);
    updateConfig();
  }
  if (el.id === "custom-days") {
    if (el.validity.valid) {
      config.days = Number(el.value);
      updateConfig();
    }
  }
  if (el.id === "detail-days") {
    const p = PACKAGES.find(
      (p) => p.id === new URLSearchParams(location.search).get("id"),
    );
    $("#detail-total").textContent = money(
      p.price * Number(el.value) + selectedTravelFee("detail"),
    );
  }
});
$("#dialog").addEventListener("click", (e) => {
  if (e.target === $("#dialog")) {
    const r = e.target.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      e.target.close();
  }
});
async function render() {
  header();
  footer();
  const p = route();
  const views = {
    "index.html": home,
    "csomagok.html": packages,
    "csomag.html": detail,
    "osszeallito.html": custom,
    "kedvencek.html": favoritesPage,
    "rolunk.html": about,
    "kapcsolat.html": contactPage,
    "osszehasonlitas.html": comparePage,
    "termek.html": productPage,
    "ajanlo.html": recommenderPage,
    "bejelentkezes.html": () => accountPage(false),
    "regisztracio.html": () => accountPage(true),
    "fiok.html": accountHome,
    "kosar.html": cartPage,
    "penztar.html": checkoutPage,
  };
  $("#main").innerHTML = (views[p] || home)();
  document.title = `${{ "index.html": "Egy életérzés. A tiéd.", "csomagok.html": "Élménycsomagok", "csomag.html": "A kiválasztott élmény", "osszeallito.html": "Saját élmény", "kedvencek.html": "Kedvenceim", "rolunk.html": "Rólunk", "kapcsolat.html": "Kapcsolat", "osszehasonlitas.html": "Összehasonlítás", "termek.html": "Kollekciórészletek", "ajanlo.html": "Személyes élményajánló", "bejelentkezes.html": "Bejelentkezés", "regisztracio.html": "Regisztráció", "fiok.html": "Fiókom", "kosar.html": "Kosaram", "penztar.html": "Demó pénztár" }[p] || "Curated living"} — MAISON`;
  const places = [...new Set(PACKAGES.map((item) => item.location))].sort();
  for (const id of ["home-location", "location-filter"]) {
    const el = document.getElementById(id);
    if (el) {
      el.innerHTML =
        '<option value="all">Összes helyszín</option>' +
        places
          .map(
            (place) => '<option value="' + place + '">' + place + "</option>",
          )
          .join("");
      if (id === "location-filter") el.value = filter.location;
    }
  }
  if (p === "csomagok.html") updateResults();
  if (p === "osszeallito.html") updateConfig();
  if (["csomag.html", "osszeallito.html"].includes(p))
    initializeBookingFields(p === "csomag.html" ? "detail" : "custom");
  if (typeof initJourney === "function") await initJourney();
  if (typeof initSalon === "function") initSalon();
  if (typeof initComfort === "function") await initComfort();
}
document.addEventListener("DOMContentLoaded", initApp);
function accountHome() {
  if (!currentUser)
    return '<section class="container empty"><h1>A személyes élményeid.</h1><p>A fiókod megtekintéséhez jelentkezz be.</p><a class="btn btn-gold" href="bejelentkezes.html">Bejelentkezés</a></section>';
  return (
    '<section class="container page-heading"><span class="eyebrow">A SAJÁT MAISON-VILÁGOD</span><h1>Üdvözlünk,<br><em>' +
    escapeHtml(currentUser.nev) +
    ".</em></h1><p>" +
    escapeHtml(currentUser.email) +
    '</p><div class="account-toolbar"><a class="btn btn-outline" href="kedvencek.html">Kedvenceim</a>' +
    (currentUser.szerep === "admin"
      ? '<a class="btn btn-outline" href="/api/admin/letoltes">WPF adminprogram letöltése · Windows</a>'
      : "") +
    '<button class="btn btn-outline" id="logout-button">Kijelentkezés</button></div></section><section class="container selection"><h2>A mentett <em>érdeklődéseid.</em></h2><p>Csak a bejelentkezve mentett érdeklődések kapcsolódnak a fiókodhoz. Egyik sem jelent végleges foglalást.</p><div id="my-requests"><p>Betöltés…</p></div></section><section class="container selection"><h2>A követett <em>rendeléseid.</em></h2><p>A rendelések a helyi bemutatórendszer foglaltsági naptárába kerülnek. Valódi fizetés nem történik.</p><div id="my-orders"></div></section>'
  );
}
