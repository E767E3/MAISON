function galleryMarkup(images, title, id) {
  const urls = [...new Set((images || []).filter((url) => imageUrl(url)))];
  if (!urls.length)
    return '<p class="catalog-note">Ehhez a tételhez még nincs kép.</p>';
  return (
    '<div class="gallery" data-gallery="' +
    escapeHtml(id) +
    '" data-index="0"><div class="gallery-stage"><img class="gallery-main" src="' +
    imageUrl(urls[0]) +
    '" alt="' +
    title +
    ' — 1. kép" referrerpolicy="no-referrer"><button type="button" class="comfort-expand-gallery" data-expand-gallery aria-label="Teljes képernyős galéria">Nagyítás ↗</button>' +
    (urls.length > 1
      ? '<button type="button" class="gallery-prev" data-gallery-step="-1" aria-label="Előző kép">‹</button><button type="button" class="gallery-next" data-gallery-step="1" aria-label="Következő kép">›</button>'
      : "") +
    '<span class="gallery-counter" aria-live="polite">1 / ' +
    urls.length +
    '</span></div><div class="gallery-thumbs" role="group" aria-label="Képválasztás">' +
    urls
      .map(
        (url, index) =>
          '<button type="button" data-gallery-index="' +
          index +
          '" data-url="' +
          imageUrl(url) +
          '" aria-label="' +
          title +
          " — " +
          (index + 1) +
          '. kép" aria-pressed="' +
          (index === 0) +
          '" class="' +
          (index === 0 ? "selected" : "") +
          '"><img src="' +
          imageUrl(url) +
          '" alt="" loading="lazy" referrerpolicy="no-referrer"></button>',
      )
      .join("") +
    "</div></div>"
  );
}
function componentGalleries(p) {
  return (
    '<section class="component-galleries"><h2>A csomag <em>képei.</em></h2>' +
    [
      ["car", "Az autó"],
      ["style", "A ruhatár"],
      ["jewel", "Az ékszerek"],
    ]
      .map(([key, title]) => {
        const item = CUSTOM[key].find((item) => item.id === p.itemIds[key]);
        return item
          ? '<section class="component-gallery"><span class="eyebrow">' +
              title +
              "</span><h3>" +
              item.name +
              "</h3>" +
              galleryMarkup(item.images, item.name, "detail-" + key) +
              "</section>"
          : "";
      })
      .join("") +
    "</section>"
  );
}
function moveGallery(root, index) {
  const buttons = [...root.querySelectorAll("[data-gallery-index]")];
  if (!buttons.length) return;
  index = (index + buttons.length) % buttons.length;
  root.dataset.index = index;
  const image = root.querySelector(".gallery-main");
  image.src = buttons[index].dataset.url;
  image.alt = buttons[index].getAttribute("aria-label");
  root.querySelector(".gallery-counter").textContent =
    index + 1 + " / " + buttons.length;
  buttons.forEach((button, i) => {
    button.classList.toggle("selected", i === index);
    button.setAttribute("aria-pressed", String(i === index));
  });
}
document.addEventListener("click", function (event) {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.hasAttribute("data-gallery-index"))
    moveGallery(
      button.closest("[data-gallery]"),
      Number(button.dataset.galleryIndex),
    );
  if (button.hasAttribute("data-gallery-step")) {
    const root = button.closest("[data-gallery]");
    moveGallery(
      root,
      Number(root.dataset.index) + Number(button.dataset.galleryStep),
    );
  }
  if (button.dataset.openGallery) {
    const item = CUSTOM[button.dataset.openGallery]?.find(
      (item) => item.id === Number(button.dataset.itemId),
    );
    if (item)
      modal(
        '<span class="eyebrow">A RÉSZLETEK KÖZELRŐL</span><h2>' +
          item.name +
          "</h2>" +
          galleryMarkup(item.images, item.name, "item-modal") +
          "<p>" +
          item.description +
          "</p>",
      );
  }
});
document.addEventListener("keydown", function (event) {
  const root = event.target.closest("[data-gallery]");
  if (!root || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
  event.preventDefault();
  moveGallery(
    root,
    Number(root.dataset.index) + (event.key === "ArrowRight" ? 1 : -1),
  );
});
