// Közös foglalási mezők, adatbázisos kosár és kizárólag demó pénztár.
function travelLabel(value) {
  return (
    {
      nincs: "Önálló érkezés",
      transzfer: "Reptéri transzfer",
      repteri_auto: "Bérelt autó a repülőtéren",
    }[value] || value
  );
}
function plusDays(date, nights) {
  const d = new Date(date + "T12:00:00Z");
  if (!Number.isFinite(d.getTime())) return "";
  d.setUTCDate(d.getUTCDate() + Number(nights));
  return d.toISOString().slice(0, 10);
}
function bookingFields(prefix, capacity) {
  return `<fieldset class="booking-options" data-booking-prefix="${prefix}"><legend>Az érkezés részletei</legend>
  <label>Távozás<input id="${prefix}-departure" type="date" min="${plusDays(today(), 1)}" required></label>
  <label>Vendégek száma <small id="${prefix}-capacity">Legfeljebb ${capacity} fő</small><input id="${prefix}-guests" type="number" min="1" max="${capacity}" step="1" value="${Math.min(2, capacity)}" required></label>
  <details class="guest-details" open><summary>Vendégek neme: férfi / nő</summary><p class="fine-print">Vendégenként válassz. Az adat az összeállítás része, az árat nem befolyásolja.</p><div id="${prefix}-people"></div></details>
  <label>Hogyan érkeznél?<select id="${prefix}-travel">${Object.entries(
    TRAVEL_FEES,
  )
    .map(
      ([key, price]) =>
        `<option value="${key}">${travelLabel(key)}${price ? " · +" + money(price) : ""}</option>`,
    )
    .join("")}</select></label>
  <label id="${prefix}-flight-wrap" hidden>Járatszám / érkezési idő · opcionális<input id="${prefix}-flight" maxlength="100" placeholder="Pl. W6 1234 · 14:30"></label>
  <p class="fine-print">A reptéri szolgáltatások egyszeri demódíjak. A transzfer és a reptéri autóátvétel közül egy választható.</p></fieldset>`;
}
function selectedTravelFee(prefix) {
  return Number(
    TRAVEL_FEES[
      document.getElementById(prefix + "-travel")?.value || "nincs"
    ] || 0,
  );
}
function selectedOptions(prefix) {
  return {
    vendegszam: Number(document.getElementById(prefix + "-guests").value),
    vendegek: [...document.querySelectorAll(`#${prefix}-people select`)].map(
      (el) => el.value,
    ),
    utazas: document.getElementById(prefix + "-travel").value,
    jarat: document.getElementById(prefix + "-flight").value,
    tavozas: document.getElementById(prefix + "-departure").value,
  };
}
function renderPeople(prefix) {
  const host = document.getElementById(prefix + "-people");
  const old = [...host.querySelectorAll("select")].map((el) => el.value);
  const input = document.getElementById(prefix + "-guests");
  const count = Math.min(
    Number(input.max),
    Math.max(1, Number(input.value) || 1),
  );
  host.innerHTML = Array.from(
    { length: count },
    (_, i) =>
      `<label>${i + 1}. vendég<select required data-guest-gender aria-label="${i + 1}. vendég neme">${[
        ["", "Válassz…"],
        ["no", "Nő"],
        ["ferfi", "Férfi"],

      ]
        .map(
          ([value, label]) =>
            `<option value="${value}" ${old[i] === value ? "selected" : ""}>${label}</option>`,
        )
        .join("")}</select></label>`,
  ).join("");
}
function initializeBookingFields(prefix) {
  if (!document.getElementById(prefix + "-guests")) return;
  renderPeople(prefix);
  syncDeparture(prefix);
}
function syncDeparture(prefix) {
  const arrival = document.getElementById(prefix + "-date");
  const departure = document.getElementById(prefix + "-departure");
  departure.min = plusDays(arrival.value, 1);
  departure.max = plusDays(arrival.value, 14);
  departure.value = plusDays(
    arrival.value,
    document.getElementById(prefix + "-days").value,
  );
}
function validateBookingFields(prefix) {
  const fields = [
    prefix + "-date",
    prefix + "-days",
    prefix + "-departure",
    prefix + "-guests",
    prefix + "-flight",
  ];
  return fields.every((id) => document.getElementById(id).reportValidity()) &&
    [...document.querySelectorAll(`#${prefix}-people select`)].every(el => el.reportValidity());
}
function refreshBookingPrice(prefix) {
  if (prefix === "custom") updateConfig();
  else {
    const p = PACKAGES.find(
      (p) => p.id === new URLSearchParams(location.search).get("id"),
    );
    if (p)
      document.getElementById("detail-total").textContent = money(
        p.price * Number(document.getElementById("detail-days").value) +
          selectedTravelFee(prefix),
      );
  }
}
document.addEventListener("change", (event) => {
  const el = event.target;
  if (el.matches(".option input") && el.name === "stay") {
    const capacity = CUSTOM.stay[Number(el.value)].capacity;
    const guests = document.getElementById("custom-guests");
    guests.max = capacity;
    if (Number(guests.value) > capacity) guests.value = capacity;
    document.getElementById("custom-capacity").textContent =
      `Legfeljebb ${capacity} fő`;
    renderPeople("custom");
  }
  const prefix = el.id.startsWith("detail-")
    ? "detail"
    : el.id.startsWith("custom-")
      ? "custom"
      : null;
  if (!prefix || !document.getElementById(prefix + "-departure")) return;
  if (el.id === prefix + "-guests") renderPeople(prefix);
  if ([prefix + "-date", prefix + "-days"].includes(el.id))
    syncDeparture(prefix);
  if (el.id === prefix + "-departure") {
    const start = document.getElementById(prefix + "-date").value;
    const n = Math.round(
      (new Date(el.value + "T12:00:00Z") - new Date(start + "T12:00:00Z")) /
        86400000,
    );
    if (Number.isInteger(n) && n >= 1 && n <= 14) {
      const days = document.getElementById(prefix + "-days");
      if (
        days.tagName === "SELECT" &&
        ![...days.options].some((o) => Number(o.value) === n)
      )
        days.add(new Option(`${n} éjszaka`, n));
      days.value = n;
      if (prefix === "custom") config.days = n;
    }
  }
  if (el.id === prefix + "-travel")
    document.getElementById(prefix + "-flight-wrap").hidden =
      el.value === "nincs";
  refreshBookingPrice(prefix);
});
async function addToCart(customMode, p, button) {
  const prefix = customMode ? "custom" : "detail";
  if (!validateBookingFields(prefix)) return;
  const body = selectionBody(customMode, p);
  if (!currentUser) {
    sessionStorage.setItem("maison-pending-cart", JSON.stringify(body));
    modal(
      '<span class="eyebrow">A SZEMÉLYES KOSARAD</span><h2>Mentsük el<br><em>az élményed.</em></h2><p>A kosár a fiókodhoz tartozik, így később is visszatérhetsz hozzá. A választásodat megőrizzük a belépés idejére.</p><a class="btn btn-gold" href="bejelentkezes.html">Bejelentkezem</a><a class="btn btn-outline" href="regisztracio.html">Fiókot hozok létre</a>',
    );
    return;
  }
  button.disabled = true;
  const result = await apiCall("/api/kosar", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  button.disabled = false;
  if (!result.ok) {
    toast(result.json.error);
    return;
  }
  await refreshCartBadge();
  modal(
    '<span class="eyebrow">A KOSARADBAN VAN</span><h2>Egy lépéssel<br><em>közelebb.</em></h2><p>' +
      escapeHtml(result.json.data.ajanlat.nev) +
      "</p><strong>" +
      money(result.json.data.ajanlat.osszeg) +
      '</strong><p>A következő oldalon áttekintheted a részleteket.</p><a class="btn btn-gold" href="kosar.html">Megnézem a kosaram</a><button class="btn btn-outline dialog-close">Tovább nézelődöm</button>',
  );
}
document.addEventListener("click", async (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.cart)
    addToCart(
      false,
      PACKAGES.find((p) => p.id === button.dataset.cart),
      button,
    );
  if (button.id === "custom-cart") addToCart(true, null, button);
  if (button.dataset.removeCart) {
    button.disabled = true;
    const result = await apiCall("/api/kosar/" + button.dataset.removeCart, {
      method: "DELETE",
    });
    if (!result.ok) {
      toast(result.json.error);
      button.disabled = false;
      return;
    }
    await loadCart();
    await refreshCartBadge();
  }
  if (button.id === "refresh-cart") loadCart();
});
async function refreshCartBadge() {
  const el = document.getElementById("cart-count");
  if (!el || !currentUser) return;
  const result = await apiCall("/api/kosar");
  if (result.ok) el.textContent = result.json.data.tetelek.length || "";
}
function cartPage() {
  return `<section class="container page-heading"><span class="eyebrow">AMIT MAGADNAK VÁLASZTOTTÁL</span><h1>A következő<br><em>jó emléked.</em></h1><p>A csomagok bérlésre szólnak. Nézd át az időpontokat és a személyes részleteket.</p></section><section class="container commerce-layout"><div id="cart-content" aria-live="polite">Betöltés…</div><aside class="booking-panel"><span class="eyebrow">A TELJES VÁLOGATÁSOD</span><h2>Az élmény <em>ára.</em></h2><div id="cart-summary"></div><p class="fine-print">A demó pénztárban nem történik pénzlevonás vagy valódi foglalás.</p><a class="underlined" href="csomagok.html">Tovább válogatok</a></aside></section>`;
}
function checkoutPage() {
  return `<section class="container page-heading"><span class="eyebrow">EGY UTOLSÓ PILLANTÁS</span><h1>Minden részlet<br><em>a helyén.</em></h1><p>Demó pénztár · bankkártyaadat és pénzlevonás nélkül.</p></section><section class="container commerce-layout"><div><div id="cart-content" aria-live="polite">Betöltés…</div><form id="checkout-form" class="checkout-form" hidden><h2>Kapcsolattartó <em>adatai.</em></h2><label>Teljes név<input name="nev" minlength="2" maxlength="80" autocomplete="name" required></label><label>E-mail-cím<input name="email" type="email" maxlength="150" autocomplete="email" required></label><div class="demo-payment"><strong>Demó fizetés</strong><p>A fizetési folyamat bemutatása. Nincs bankkártyamező és nincs fizetési szolgáltató.</p></div><label class="checkbox"><input name="consent" type="checkbox" required><span>Tudomásul veszem, hogy csak demó rendelést mentek. Valódi foglalás és fizetés nem történik.</span></label><div id="checkout-status" aria-live="polite"></div><button class="btn btn-gold" type="submit">Demó rendelés mentése · nincs fizetés</button></form></div><aside class="booking-panel"><h2>Az élmény <em>ára.</em></h2><div id="cart-summary"></div><a class="underlined" href="kosar.html">Vissza a kosárhoz</a></aside></section>`;
}
let checkoutTotal = 0;
let checkoutKey = null;
async function loadCart() {
  const host = document.getElementById("cart-content");
  const summary = document.getElementById("cart-summary");
  if (!host) return;
  if (!currentUser) {
    host.innerHTML =
      '<div class="empty"><h2>A személyes kosarad.</h2><p>A kosár megtekintéséhez jelentkezz be.</p><a class="btn btn-gold" href="bejelentkezes.html">Bejelentkezés</a></div>';
    summary.textContent = "Bejelentkezés szükséges.";
    return;
  }
  const pending = sessionStorage.getItem("maison-pending-cart");
  if (pending) {
    sessionStorage.removeItem("maison-pending-cart");
    const result = await apiCall("/api/kosar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: pending,
    });
    if (!result.ok)
      toast(result.json.error || "A korábbi választást nem sikerült menteni.");
  }
  const result = await apiCall("/api/kosar");
  if (!result.ok) {
    host.textContent = result.json.error;
    summary.innerHTML =
      '<button id="refresh-cart" class="btn btn-outline">Újrapróbálom</button>';
    return;
  }
  const data = result.json.data;
  checkoutTotal = data.osszeg;
  if (!data.tetelek.length) {
    host.innerHTML =
      '<div class="empty"><h2>Még bármi <em>lehet.</em></h2><p>A kosarad üres. Keress egy hozzád illő élményt.</p><a class="btn btn-gold" href="csomagok.html">Felfedezem a csomagokat</a></div>';
    summary.textContent = money(0);
    const form = document.getElementById("checkout-form");
    if (form) form.hidden = true;
    return;
  }
  host.innerHTML = data.tetelek
    .map((item) => {
      const a = item.ajanlat;
      if (!a)
        return `<article class="cart-card"><h3>Ez az összeállítás felülvizsgálatra vár.</h3><p role="alert">${escapeHtml(item.hiba)}</p><button class="btn btn-outline" data-remove-cart="${item.id}">Eltávolítom</button></article>`;
      return `<article class="cart-card">${a.kep ? `<img class="cart-cover" src="${imageUrl(a.kep)}" alt="${escapeHtml(a.nev)}" loading="lazy">` : ""}<span class="eyebrow">${a.csomag_id ? "VÁLOGATOTT CSOMAG" : "SAJÁT ÉLMÉNY"}</span><h2>${escapeHtml(a.nev)}</h2><p>${a.tetelek.map(escapeHtml).join(" · ")}</p><dl class="booking-facts"><div><dt>Időpont</dt><dd>${escapeHtml(a.erkezes)} – ${escapeHtml(a.tavozas)} · ${a.ejszakak} éj</dd></div><div><dt>Vendégek</dt><dd>${a.opciok.vendegszam} fő</dd></div><div><dt>Vendégadatok</dt><dd>${a.opciok.vendegek.map((value, i) => `${i + 1}. vendég: ${{ nem_adom_meg: "Nincs megadva", no: "Nő", ferfi: "Férfi", egyeb: "Egyéb" }[value]}`).join(" · ")}</dd></div><div><dt>Érkezés</dt><dd>${escapeHtml(travelLabel(a.opciok.utazas))}${a.opciok.jarat ? " · " + escapeHtml(a.opciok.jarat) : ""}</dd></div></dl><div class="price-line"><span>Csomag · ${a.ejszakak} éj</span><span>${money(a.osszeg - a.utazas_dij)}</span></div><div class="price-line"><span>Egyszeri utazási díj</span><span>${money(a.utazas_dij)}</span></div><div class="cart-card-bottom"><strong>${money(a.osszeg)}</strong><button class="text-button" data-remove-cart="${item.id}">Eltávolítom</button></div><a class="underlined" href="${a.csomag_id ? "csomag.html?id=" + encodeURIComponent(PACKAGES.find((p) => p.dbId === a.csomag_id)?.id || "") : "osszeallito.html"}">Új időponttal vagy igényekkel állítom össze</a></article>`;
    })
    .join("");
  summary.innerHTML = `<p>${data.tetelek.length} összeállítás</p><div class="price-line total"><span>Összesen</span><strong>${money(data.osszeg)}</strong></div>`;
  if (!data.ervenyes)
    summary.innerHTML +=
      '<p role="alert">A hibás tételeket távolítsd el a folytatáshoz.</p>';
  else if (route() === "kosar.html")
    summary.innerHTML +=
      '<a class="btn btn-gold" href="penztar.html">Tovább a demó pénztárhoz</a>';
  const form = document.getElementById("checkout-form");
  if (form) {
    form.hidden = !data.ervenyes;
    form.elements.nev.value = currentUser.nev;
    form.elements.email.value = currentUser.email;
  }
  await refreshCartBadge();
}
document.addEventListener("submit", async (event) => {
  if (event.target.id !== "checkout-form") return;
  event.preventDefault();
  const form = event.target;
  if (!form.reportValidity()) return;
  const button = form.querySelector("[type=submit]");
  button.disabled = true;
  checkoutKey ||= crypto.randomUUID();
  const result = await apiCall("/api/penztar/demo", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      nev: form.elements.nev.value,
      email: form.elements.email.value,
      demo_elfogadva: form.elements.consent.checked,
      kulcs: checkoutKey,
      elvart_osszeg: checkoutTotal,
    }),
  });
  button.disabled = false;
  if (!result.ok) {
    showStatus("checkout-status", false, result.json.error);
    if (result.status === 409) {
      checkoutKey = null;
      await loadCart();
    }
    return;
  }
  document.getElementById("main").innerHTML =
    `<section class="container empty checkout-success"><span class="eyebrow">DEMÓ RENDELÉS · #${result.json.data.id}</span><h1>Az élményed<br><em>összeállt.</em></h1><p>A demó rendelésedet elmentettük.</p><p><strong>Fizetés és valódi foglalás nem történt.</strong></p><p>${money(result.json.data.osszeg)}</p><a class="btn btn-gold" href="fiok.html">Megnézem a fiókomban</a><a class="btn btn-outline" href="csomagok.html">Új élményt keresek</a></section>`;
  await refreshCartBadge();
});
async function loadMyOrders() {
  const host = document.getElementById("my-orders");
  if (!currentUser || !host) return;
  const result = await apiCall("/api/rendelesek");
  if (!result.ok) {
    host.textContent = result.json.error;
    return;
  }
  host.innerHTML = result.json.data.length
    ? result.json.data
        .map(
          (row) =>
            `<article class="request-record"><span class="eyebrow">DEMÓ RENDELÉS #${row.id}</span><h3>${money(row.osszeg)}</h3><p>${escapeHtml(row.letrehozva)} · nincs fizetés</p>${row.tetelek.map((a) => `<p>${escapeHtml(a.nev)} · ${escapeHtml(a.erkezes)} – ${escapeHtml(a.tavozas)} · ${a.opciok.vendegszam} fő · ${escapeHtml(travelLabel(a.opciok.utazas))}</p>`).join("")}</article>`,
        )
        .join("")
    : "<p>Még nincs demó rendelésed.</p>";
}
