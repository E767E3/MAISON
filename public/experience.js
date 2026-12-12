// A tanórai minta mintájára: DOM-elemek, állapot, szűrés, skeleton és toast.
function renderSkeletons(count = 3) {
  return `<section class="container selection" aria-busy="true" aria-label="Kínálat betöltése"><h1>Az élményed összeáll…</h1><p role="status">Kínálat betöltése az adatbázisból.</p><div class="cards">${Array.from({ length: count }, () => '<article class="loading-card" aria-hidden="true"><div class="skeleton loading-media"></div><div class="skeleton loading-title"></div><div class="skeleton loading-line"></div></article>').join('')}</div></section>`;
}
function showToast(message, type = 'success', duration = 3500) {
  let host = document.getElementById('toastContainer');
  if (!host) {
    host = document.createElement('div'); host.id = 'toastContainer';
    document.body.append(host);
  }
  while (host.children.length >= 3) host.firstElementChild.remove();
  const toast = document.createElement('div'); toast.className = 'app-toast app-toast--' + type;
  toast.setAttribute('role', type === 'danger' ? 'alert' : 'status');
  const text = document.createElement('span'); text.textContent = message;
  const close = document.createElement('button'); close.type = 'button'; close.textContent = '×';
  close.setAttribute('aria-label', 'Értesítés bezárása');
  close.addEventListener('click', () => toast.remove());
  toast.append(text, close); host.append(toast);
  setTimeout(() => toast.remove(), duration);
}
function wardrobeFilters(key) {
  return `<div class="wardrobe-filters" data-filter-group="${key}"><label>Kollekció<select data-wardrobe-gender="${key}"><option value="all">Mindegyik</option><option value="ferfi">Férfi</option><option value="no">Női</option><option value="uniszex">Uniszex</option></select></label><label>Keresés<input type="search" data-wardrobe-search="${key}" placeholder="Név alapján…" maxlength="150"></label><p class="fine-print" data-wardrobe-count="${key}" aria-live="polite">${CUSTOM[key].length} választható összeállítás</p><p class="fine-print">A képes kollekció az első vendég nemét követi. A többi vendég ruháját és ékszerét a saját vendégkártyáján választhatod ki.</p><p class="fine-print">A galériák valós fotókból álló stílusinspirációk; nem ugyanazon termék különböző nézetei. A szűrés a találatokat módosítja. A kiválasztott összeállítás az összesítőben látható; új választásig megmarad.</p></div>`;
}
function filterWardrobe(key) {
  const dropdown=document.querySelector(`[data-wardrobe-gender="${key}"]`);if(!dropdown)return;
  const person=document.querySelector('#custom-people [data-guest-gender]')?.value;
  dropdown.disabled=['no','ferfi'].includes(person);if(dropdown.disabled)dropdown.value=person;
  const gender = dropdown.value || 'all';
  const search = (document.querySelector(`[data-wardrobe-search="${key}"]`)?.value || '').trim().toLocaleLowerCase('hu-HU');
  let count = 0;
  document.querySelectorAll(`[data-collection="${key}"] .option-with-gallery`).forEach(card => {
    const matches = (gender === 'all' || card.dataset.gender === gender) && card.dataset.search.includes(search);
    card.hidden = !matches; if (matches) count++;
  });
  document.querySelector(`[data-wardrobe-count="${key}"]`).textContent = count ? `${count} találat` : 'Nincs találat. Válassz másik szűrőt.';
}
let filterTimer;
document.addEventListener('input', event => {
  if (!event.target.dataset.wardrobeSearch) return;
  const key = event.target.dataset.wardrobeSearch;
  clearTimeout(filterTimer); filterTimer = setTimeout(() => filterWardrobe(key), 180);
});
document.addEventListener('change', event => {
  if (event.target.dataset.wardrobeGender) filterWardrobe(event.target.dataset.wardrobeGender);
});
let drawerRequest = 0;
async function openCartDrawer() {
  let drawer = document.getElementById('cartDrawer');
  if (!drawer) {
    drawer = document.createElement('dialog'); drawer.id = 'cartDrawer'; drawer.className = 'cart-drawer';
    drawer.setAttribute('aria-labelledby', 'cartDrawerTitle');
    drawer.innerHTML = '<header><h2 id="cartDrawerTitle">A kosarad</h2><button type="button" data-close-drawer aria-label="Kosár bezárása">×</button></header><div data-drawer-content role="status"></div><footer><a class="btn btn-outline" href="kosar.html">Részletes kosár</a><a class="btn btn-gold" href="penztar.html">Demó pénztár</a></footer>';
    drawer.querySelector('[data-close-drawer]').addEventListener('click', () => { drawerRequest++; drawer.close(); });
    document.body.append(drawer);
  }
  if (!drawer.open) drawer.showModal();
  const request = ++drawerRequest;
  const content = drawer.querySelector('[data-drawer-content]'); content.textContent = 'Kosár betöltése…';
  const result = await apiCall('/api/kosar');
  if (request !== drawerRequest || !drawer.open) return;
  if (!result.ok) { content.textContent = result.json.error || 'A kosár nem tölthető be.'; return; }
  const data = result.json.data;
  content.innerHTML = data.tetelek.length ? data.tetelek.map(item => {
    const quote = item.ajanlat;
    return `<article class="drawer-item"><h3>${escapeHtml(quote?.nev || 'Felülvizsgálandó összeállítás')}</h3><p>${quote ? escapeHtml(quote.erkezes) + ' · ' + quote.ejszakak + ' éj · ' + quote.opciok.vendegszam + ' fő' : escapeHtml(item.hiba || 'A tétel már nem érvényes.')}</p><strong>${quote ? money(quote.osszeg) : 'Ellenőrzés szükséges'}</strong></article>`;
  }).join('') + `<p class="drawer-total">Összesen <strong>${money(data.osszeg)}</strong></p>` : '<p>A kosarad még üres. Fedezd fel az élménycsomagokat!</p>';
}
document.addEventListener('click', event => {
  const link = event.target.closest('a.cart-link');
  if (!link || !currentUser || ['kosar.html', 'penztar.html'].includes(route())) return;
  event.preventDefault(); openCartDrawer();
});
