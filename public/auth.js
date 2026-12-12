// MySQL-re kötött regisztráció és szerveroldali munkamenetes belépés.
function accountPage(register = false) {
  return `<section class="account-layout container"><div class="account-story"><img src="${MEDIA.hero}" alt="Otthonos, elegáns MAISON-apartman"><div class="account-story-shade"></div><div class="account-story-content"><span class="eyebrow">A SAJÁT MAISON-VILÁGOD</span><h1>${register ? "Egy új fejezet.<br><em>A te történeted.</em>" : "Jó újra<br><em>itthon látni.</em>"}</h1><p>Az emlékezetes pillanatok egy személyes választással kezdődnek.</p><div class="account-benefits"><span>${icon("heart")} Kedvenc élményeid egy helyen</span><span>${icon("gem")} Személyre szabott részletek</span><span>${icon("home")} Egy világ, ami hozzád illik</span></div></div></div><div class="account-content"><div class="account-tabs" aria-label="Fiókműveletek"><a href="bejelentkezes.html" ${!register ? 'aria-current="page"' : ""}>Bejelentkezés</a><a href="regisztracio.html" ${register ? 'aria-current="page"' : ""}>Regisztráció</a></div><span class="eyebrow">${register ? "LEGYÉL RÉSZESE" : "A TE SZEMÉLYES TERED"}</span><h2>${register ? "Az első lépés<br><em>hozzád vezet.</em>" : "Üdvözlünk<br><em>újra.</em>"}</h2><p class="account-intro">${register ? "Hozd létre a saját MAISON-fiókod. A következő különleges élmény itt kezdődik." : "Lépj be, és folytasd a saját élményeid történetét."}</p><form class="account-form" id="account-form" data-mode="${register ? "register" : "login"}" action="#" method="post">${register ? '<label for="account-name">Teljes neved</label><input id="account-name" name="name" autocomplete="name" placeholder="Hogy szólíthatunk?" minlength="2" maxlength="80" required>' : ""}<label for="account-email">E-mail-cím</label><input id="account-email" name="email" type="email" autocomplete="email" placeholder="pelda@email.hu" maxlength="150" required><label for="account-password">Jelszó</label><div class="password-field"><input id="account-password" name="password" type="password" autocomplete="${register ? "new-password" : "current-password"}" placeholder="${register ? "Legalább 8 karakter" : "A jelszavad"}" ${register ? 'minlength="8"' : ""} maxlength="128" required><button type="button" class="password-toggle" data-password="account-password" aria-controls="account-password" aria-label="Jelszó megjelenítése" aria-pressed="false">${eyeIcon()}</button></div>${register ? `<p class="password-hint" id="password-hint">Legalább 8 karakter, legfeljebb 72 UTF-8 bájt (az ékezetek több bájtot foglalhatnak).</p><label for="account-confirm">Jelszó megerősítése</label><div class="password-field"><input id="account-confirm" name="confirm" type="password" autocomplete="new-password" placeholder="Még egyszer a jelszavad" minlength="8" maxlength="128" required aria-describedby="password-match"><button type="button" class="password-toggle" data-password="account-confirm" aria-controls="account-confirm" aria-label="Jelszó megjelenítése" aria-pressed="false">${eyeIcon()}</button></div><p class="form-error" id="password-match" aria-live="polite"></p><label class="checkbox"><input type="checkbox" required><span>Hozzájárulok a tesztfiókom adatainak mentéséhez a helyi MySQL adatbázisban.</span></label>` : `<div class="account-form-options"><label class="checkbox"><input type="checkbox" name="remember"><span>Maradjak bejelentkezve</span></label><button class="text-button" type="button" data-forgot-password>Elfelejtett jelszó?</button></div>`}<div id="auth-status" aria-live="polite"></div><button class="btn btn-gold" type="submit">${register ? "Fiók létrehozása" : "Bejelentkezés"}</button><div class="account-demo"><span>HELYI ADATBÁZISOS PROJEKT</span><p>A fiók a helyi MySQL adatbázisba kerül. A jelszó sózott hashként tárolódik. Használj tesztadatokat.</p></div></form><p class="account-switch">${register ? 'Már van fiókod? <a href="bejelentkezes.html">Jelentkezz be</a>' : 'Most jársz itt először? <a href="regisztracio.html">Hozz létre fiókot</a>'}</p><a class="account-back" href="csomagok.html">Inkább tovább nézelődöm</a></div></section>`;
}
function eyeIcon(hidden = false) {
  return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>${hidden ? '<path d="m3 3 18 18"/>' : ""}</svg>`;
}
document.addEventListener("click", function (event) {
  const toggle = event.target.closest("[data-password]");
  if (toggle) {
    const input = document.getElementById(toggle.dataset.password);
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    toggle.setAttribute(
      "aria-label",
      show ? "Jelszó elrejtése" : "Jelszó megjelenítése",
    );
    toggle.setAttribute("aria-pressed", String(show));
    toggle.innerHTML = eyeIcon(show);
  }
  if (event.target.closest("[data-forgot-password]"))
    modal(
      '<span class="eyebrow">JELSZÓKEZELÉS</span><h2>Segítünk<br><em>visszatalálni.</em></h2><p>Az e-mailes jelszó-visszaállítás ebben a helyi projektben nincs megvalósítva. A regisztráció és a bejelentkezés működik, visszaállító e-mailt azonban nem küldünk.</p><button class="btn btn-gold dialog-close">Rendben</button>',
    );
});
function validateAccountPasswords() {
  const confirm = document.getElementById("account-confirm");
  if (!confirm) return;
  const mismatch =
    confirm.value !== "" &&
    confirm.value !== document.getElementById("account-password").value;
  confirm.setCustomValidity(mismatch ? window.maisonT("A két jelszó nem egyezik.") : "");
  confirm.setAttribute("aria-invalid", String(mismatch));
  document.getElementById("password-match").textContent = mismatch
    ? "A két jelszó nem egyezik."
    : "";
}
document.addEventListener("input", function (event) {
  if (event.target.matches("#account-password,#account-confirm"))
    validateAccountPasswords();
});
document.addEventListener("submit", async function (event) {
  if (event.target.id !== "account-form") return;
  event.preventDefault();
  validateAccountPasswords();
  const form = event.target;
  if (!form.reportValidity()) return;
  const register = form.dataset.mode === "register";
  const body = {
    email: document.getElementById("account-email").value.trim(),
    jelszo: document.getElementById("account-password").value,
  };
  if (register && new TextEncoder().encode(body.jelszo).length > 72) {
    showStatus(
      "auth-status",
      false,
      "A jelszó legfeljebb 72 UTF-8 bájt lehet.",
    );
    return;
  }
  if (register) body.nev = document.getElementById("account-name").value.trim();
  else body.megjegyez = form.elements.remember.checked;
  const button = form.querySelector("[type=submit]");
  const label = button.textContent;
  button.disabled = true;
  button.textContent = "Feldolgozás…";
  const { status, ok, json } = await apiCall(
    register ? "/api/regisztracio" : "/api/bejelentkezes",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
  );
  button.disabled = false;
  button.textContent = label;
  if (!ok) {
    showStatus("auth-status", false, json.error || "Nem sikerült a művelet.");
    return;
  }
  form.reset();
  if (register) {
    showStatus(
      "auth-status",
      true,
      "Sikeres regisztráció (HTTP " +
        status +
        "). A fiók létrejött. Most jelentkezz be.",
    );
    modal(
      '<span class="eyebrow">SIKERES REGISZTRÁCIÓ</span><h2>A történeted<br><em>elkezdődött.</em></h2><p>A fiókod a helyi adatbázisba került. E-mail-visszaigazolás nem szükséges a projektben.</p><a class="btn btn-gold" href="bejelentkezes.html">Bejelentkezés</a>',
    );
  } else
    location.href = sessionStorage.getItem("maison-pending-cart")
      ? "kosar.html"
      : "fiok.html";
});
