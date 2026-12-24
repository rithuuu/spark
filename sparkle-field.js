// A scatter of the same gold sparkles behind the hero portrait, in random sizes. The layout is random but seeded, so it is the same on every visit
// (and on resize); positions avoid the portrait in the middle. They twinkle slowly, and hold still for visitors who prefer reduced motion.
const hero = document.querySelector('.hero');
if (hero) {
  const field = document.createElement('div');
  field.className = 'spark-field'; field.setAttribute('aria-hidden', 'true');
  let seed = 20250917; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const count = innerWidth < 700 ? 9 : 16, placed = [];   // kept scarce: a few glints, not a starfield
  for (let n = 0, tries = 0; n < count && tries < 800; tries++) {
    const x = rnd() * 100, y = rnd() * 100, sz = 8 + Math.pow(rnd(), 2.4) * 44;   // mostly small, a few large (px)
    const dx = (x - 50) / 27, dy = (y - 50) / 36;
    if (dx * dx + dy * dy < 1) continue;
    if (x < 34 && y > 84) continue;                                               // nor the caption bottom-left                                          // keep clear of the portrait
    if (placed.some(p => Math.hypot((p.x - x) * 1.6, p.y - y) < (p.s + sz) / 14)) continue;   // and of each other
    placed.push({ x, y, s: sz }); n++;
    const i = document.createElement('img');
    i.src = 'assets/sparkle.png'; i.alt = ''; i.decoding = 'async'; i.draggable = false;
    i.style.cssText = `left:${x.toFixed(2)}%;top:${y.toFixed(2)}%;width:${(sz * .83).toFixed(1)}px;--r:${(rnd() * 36 - 18).toFixed(1)}deg;--o:${(.4 + rnd() * .55).toFixed(2)};--d:${(rnd() * -7).toFixed(2)}s;--t:${(4 + rnd() * 5).toFixed(2)}s`;
    field.appendChild(i);
  }
  hero.prepend(field);
}
