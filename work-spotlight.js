// Selected work: the project index on the left drives the spotlight panel on the right.
// On wide screens a panel opens on hover, focus or click; on narrow screens the list is an accordion (tap to open).
// On both, the case your scroll lands on opens by itself: the one crossing a line a little above the middle of the screen.
(() => {
  const list = document.querySelector('.works');
  if (!list) return;
  const tabs = [...list.querySelectorAll('.work-tab')];
  list.style.setProperty('--rows', tabs.length);   // the panel runs beside every case, so it stays in view to the end of the list
  const wide = matchMedia('(min-width: 56.3125em) and (min-height: 31.3125em)');   // must match the CSS: under 500px tall it is the accordion too
  const open = (tab, focus) => {
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  };
  // ---- scroll-driven: the case under the reading line opens as you scroll through the list ----
  let scrolled = -1e9, queued = false;
  const current = () => tabs.find(t => t.getAttribute('aria-selected') === 'true');
  // a jump from the nav (or any #link) passes the list: opening cases on the way, or once it lands, would shift the page and leave the
  // visitor short of where they asked to go. So the list holds still from the click until the visitor scrolls again themselves.
  let jumping = false;
  addEventListener('click', e => { const l = e.target.closest && e.target.closest('a[href^="#"]'); if (l && l.hash.length > 1) jumping = true; }, true);
  ['touchstart', 'wheel', 'keydown'].forEach(t => addEventListener(t, () => { jumping = false; }, { capture: true, passive: true }));
  function follow() {
    if (jumping) return;
    const box = list.getBoundingClientRect(), vh = innerHeight;
    if (box.bottom < 0 || box.top > vh) return;                       // the list is off screen
    const line = vh * (wide.matches ? .45 : .35);
    let pick = tabs[0];
    for (const t of tabs) if (t.getBoundingClientRect().top <= line) pick = t;   // the last case whose row has reached the line
    const cur = current();
    if (pick === cur) return;
    if (wide.matches) { open(pick); return; }
    // narrow: opening one panel closes another above or below; keep the chosen row where it was so the page does not jump
    const before = pick.getBoundingClientRect().top;
    open(pick);
    const shift = pick.getBoundingClientRect().top - before;
    if (Math.abs(shift) > 1) scrollBy({ top: shift, behavior: 'instant' });
  }
  addEventListener('scroll', () => { scrolled = performance.now(); if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; follow(); }); } }, { passive: true });

  tabs.forEach((t, i) => {
    t.addEventListener('click', () => open(t));
    t.addEventListener('mouseenter', () => { if (wide.matches && performance.now() - scrolled > 250) open(t); });   // while scrolling, the scroll picks
    t.addEventListener('keydown', e => {
      const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (e.key === 'Home') { e.preventDefault(); open(tabs[0], true); }
      else if (e.key === 'End') { e.preventDefault(); open(tabs[tabs.length - 1], true); }
      else if (d) { e.preventDefault(); open(tabs[(i + d + tabs.length) % tabs.length], true); }
    });
  });
})();
