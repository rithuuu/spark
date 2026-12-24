// Riso stickers. They are scattered at random over the first fold (never on her face or the caption, never piled on each other).
// Press one and a corner peels up (a faint ghost stays where it was), carry it anywhere, let go and it presses down again where you put it.
// It leans a little with the speed of your hand. Keyboard: Tab to a sticker, arrow keys nudge it (Shift = further).
const hero = document.getElementById('intro');
if (hero) {
  const LIST = [['1_cat', 1359, 1072, 'cat'], ['2_dog', 1126, 1442, 'dog'], ['3_guitar', 724, 1546, 'guitar'], ['4_headphones', 1362, 1312, 'headphones'], ['5_mic', 830, 1610, 'microphone'],
    ['7_lego', 1372, 1693, 'lego dragon'], ['8_snorkel', 773, 1354, 'snorkel'], ['9_tennis', 587, 1579, 'tennis racket']];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), rnd = (a, b) => a + Math.random() * (b - a);
  const R = hero.getBoundingClientRect(), W = R.width, H = R.height;
  const S = clamp(Math.min(W, H) * .2, 90, 170);                      // longest side of a sticker, px
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let top = 10;
  // spots: random, but outside her face (an ellipse in the middle), the caption (bottom left) and not too close to one another
  const placed = [];
  const free = (x, y, rad) => {
    const fx = (x - W * .5) / (W * .21), fy = (y - H * .44) / (H * .36);
    if (fx * fx + fy * fy < 1.15) return false;
    if (x < W * .5 && y > H * .8) return false;
    const pr = document.getElementById('peel');
    if (pr) { const b = pr.getBoundingClientRect(); if (x > b.left - R.left - rad && x < b.right - R.left + rad && y > b.top - R.top - rad && y < b.bottom - R.top + rad) return false; }
    return placed.every(p => Math.hypot(p.x - x, p.y - y) > (p.rad + rad) * .8);
  };
  LIST.forEach(([file, iw, ih, name], i) => {
    const k = S / Math.max(iw, ih), w = Math.round(iw * k), h = Math.round(ih * k), rad = Math.max(w, h) / 2;
    let x = W * .15, y = H * .2;
    for (let t = 0; t < 400; t++) {
      const cx = rnd(rad + 8, W - rad - 8), cy = rnd(rad + 8, H - rad - 8);
      x = cx; y = cy; if (free(cx, cy, rad)) break;
    }
    placed.push({ x, y, rad });
    const rot = rnd(-16, 16), src = 'assets/riso/' + file + '.png';
    const set = (n, px, py, r) => { n.style.setProperty('--x', px + 'px'); n.style.setProperty('--y', py + 'px'); n.style.setProperty('--r', r + 'deg'); n.style.setProperty('--w', w + 'px'); n.style.setProperty('--h', h + 'px'); };
    const ghost = new Image(); ghost.className = 'sticker-ghost'; ghost.src = src; ghost.alt = ''; ghost.setAttribute('aria-hidden', 'true'); set(ghost, x, y, rot);
    const el = document.createElement('div');
    el.className = 'sticker' + (reduce ? '' : ' pop'); el.id = 'sticker-' + name.replace(/\W+/g, '-'); el.setAttribute('role', 'button'); el.tabIndex = 0;
    el.setAttribute('aria-label', name + ' sticker: drag to move it anywhere, arrow keys nudge it');
    el.style.animationDelay = (.5 + i * .09) + 's'; set(el, x, y, rot);
    const img = new Image(); img.src = src; img.alt = ''; img.draggable = false; el.appendChild(img);
    hero.insertBefore(ghost, hero.querySelector('.portrait')); hero.insertBefore(el, hero.querySelector('.portrait'));
    el.addEventListener('animationend', () => { el.classList.remove('pop'); el.style.animationDelay = ''; });

    let base = rot, r0 = rot, dragging = false, ox = 0, oy = 0, lastX = 0, lastT = 0, lean = 0, raf = 0;
    const place = (px, py) => { const b = hero.getBoundingClientRect(); el.style.setProperty('--x', clamp(px, 20, b.width - 20) + 'px'); el.style.setProperty('--y', clamp(py, 20, b.height - 20) + 'px'); };
    const centre = () => { const b = hero.getBoundingClientRect(), e = el.getBoundingClientRect(); return { x: e.left + e.width / 2 - b.left, y: e.top + e.height / 2 - b.top }; };
    const spin = () => { lean *= .86; el.style.setProperty('--r', (r0 + lean).toFixed(2) + 'deg'); raf = (dragging || Math.abs(lean) > .05) ? requestAnimationFrame(spin) : 0; };
    el.addEventListener('pointerdown', e => {
      e.preventDefault(); el.setPointerCapture(e.pointerId); dragging = true; el.classList.remove('settle', 'pop'); el.style.animationDelay = ''; el.classList.add('lift'); ghost.classList.add('on'); el.style.zIndex = ++top;
      const c = centre(), b = hero.getBoundingClientRect(); ox = e.clientX - b.left - c.x; oy = e.clientY - b.top - c.y; lastX = e.clientX; lastT = performance.now(); place(c.x, c.y);
      if (!raf) raf = requestAnimationFrame(spin);
    });
    el.addEventListener('pointermove', e => {
      if (!dragging) return; const b = hero.getBoundingClientRect(); place(e.clientX - b.left - ox, e.clientY - b.top - oy);
      const now = performance.now(), v = (e.clientX - lastX) / Math.max(8, now - lastT); lastX = e.clientX; lastT = now; lean = clamp(lean * .6 + v * 9, -14, 14);
    });
    const drop = () => { if (!dragging) return; dragging = false; el.classList.remove('lift'); void el.offsetWidth; el.classList.add('settle'); r0 = clamp(r0 + (Math.random() - .5) * 5, base - 14, base + 14); };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => el.addEventListener(t, drop)); addEventListener('pointerup', drop); addEventListener('blur', drop);
    el.addEventListener('keydown', e => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return;
      e.preventDefault(); e.stopPropagation(); const c = centre(), s = e.shiftKey ? 40 : 12; ghost.classList.add('on'); place(c.x + d[0] * s, c.y + d[1] * s);
    });
  });
}
