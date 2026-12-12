/* A tartalom JavaScript nélkül sem rejtett. Az animáció csak látható elemnél indul. */
(() => {
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)') || { matches: false };
  const seen = new WeakSet();
  let observer;
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(entries => {
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        if (!reduced.matches) target.classList.add('atelier-reveal');
        observer.unobserve(target);
      });
    }, { threshold: 0.08 });
  }
  function watch() {
    if (!observer || reduced.matches) return;
    document.querySelectorAll('.section-head,.package-card,.world,.tier,.steps article,.custom-banner,.account-layout,.page-heading').forEach(el => {
      if (seen.has(el)) return;
      seen.add(el); observer.observe(el);
    });
  }
  let queued = false;
  const main = document.getElementById('main');
  if (main) new MutationObserver(() => {
    if (queued) return;
    queued = true;
    (window.requestAnimationFrame || window.setTimeout)(() => { queued = false; watch(); });
  }).observe(main, { childList: true, subtree: true });
  const header = document.getElementById('header');
  function scrollHeader() { header?.classList.toggle('is-scrolled', window.scrollY > 24); }
  window.addEventListener('scroll', scrollHeader, { passive: true });
  reduced.addEventListener?.('change', () => {
    if (reduced.matches) document.querySelectorAll('.atelier-reveal').forEach(el => el.classList.remove('atelier-reveal'));
    else watch();
  });
  scrollHeader(); watch();
})();
