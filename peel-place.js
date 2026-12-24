// Six riso stickers, each the Originkit PeelSticker (assets/peel-sticker.js), scattered at random over the first fold.
// Dragging an edge peels it back and it springs flat on release; the sticker only MOVES once it is peeled completely:
// pull it past LIFT (about 70% of the box) and the whole sticker lifts off, follows your hand, and presses down where you let go.
import { mountPeelSticker } from './assets/peel-sticker.js?v=20261225a';
const hero = document.getElementById('intro');
if (hero) {
  const LIST = [['6_smiley', 'smiley'], ['5_mic', 'microphone'], ['1_cat', 'cat'], ['3_guitar', 'guitar'], ['2_dog', 'dog'], ['8_snorkel', 'snorkel']];
  const NOTE = {                                                     // the line beside each sticker while you hover it
    guitar: 'I play the guitar occasionally', smiley: 'Love to be around people', snorkel: "I've fallen in love with snorkeling",
    microphone: 'Love to sing', dog: "I love 'em", cat: "I love 'em",
  };
  const SCALE = { cat: 1.4 };                                        // per-sticker size, 1 = the default; change 1.4 to resize the cat
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), rnd = (a, b) => a + Math.random() * (b - a);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const R = hero.getBoundingClientRect(), W = R.width, H = R.height;
  // box side, px (the sticker itself fills about 70% of it). The 130px floor holds on ordinary screens; on a very short one (high zoom,
  // a phone on its side) it drops to 64px, or six 130px stickers pile onto each other and the portrait
  const S = Math.round(clamp(Math.min(Math.min(W, H) * .34, Math.sqrt(W * H * .42 / 6)), H < 420 ? 64 : 130, 290));
  const LIFT = S * .7;                                               // how far you pull before it counts as peeled completely
  let top = 10;
  const placed = [];
  const VIS = S * .36;                                               // half the visible sticker (the art fills about 70% of the box)
  // keep the "Hi, I'm Rithika" headline readable: measure it once Atelier has loaded (its width depends on the font)
  await Promise.race([document.fonts.load('400 100px Atelier'), new Promise(r => setTimeout(r, 1500))]).catch(() => {});
  // wait for every sticker picture (the PeelSticker draws a stand-in while its picture loads) and for her face, so they pop in together
  const pic = f => 'assets/riso/' + f + '.webp';
  const PRE = window.__peelPics = {};                                // decoded pictures by url: the PeelSticker draws these from its first frame (assets/peel-sticker.js)
  const load = f => new Promise(r => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => (i.decode ? i.decode() : Promise.resolve()).then(() => { PRE[pic(f)] = i; r(); }, r); i.onerror = r; i.src = pic(f); });
  const want = Object.fromEntries(LIST.map(([f]) => [f, load(f)]));
  const pics = Promise.all(Object.values(want));
  const face = new Promise(r => { if (hero.classList.contains('ready')) return r(); new MutationObserver((m, o) => { if (hero.classList.contains('ready')) { o.disconnect(); r(); } }).observe(hero, { attributes: true, attributeFilter: ['class'] }); });
  await Promise.race([Promise.all([pics, face]), new Promise(r => setTimeout(r, 9000))]);
  const hiEl = hero.querySelector('.hero-hi'), hb = hiEl && hiEl.getBoundingClientRect(), PAD = 10;
  const hi = hb && { l: hb.left - R.left - PAD, r: hb.right - R.left + PAD, t: hb.top - R.top + hb.height * .1 - PAD, b: hb.bottom - R.top - hb.height * .12 + PAD };
  // z: the sticker's size factor (SCALE)
  const onFace = (x, y, k, z) => { const fx = (x - W * .5) / (W * .22 + S * z * .3), fy = (y - H * .44) / (H * .37 + S * z * .3); return fx * fx + fy * fy < k; };
  // the instructions at the foot of the fold are kept clear too
  const hintEl = hero.querySelector('.intro-hint'), nb = hintEl && hintEl.getBoundingClientRect();
  const hint = nb && nb.width && { l: nb.left - R.left - PAD, r: nb.right - R.left + PAD, t: nb.top - R.top - PAD, b: nb.bottom - R.top + PAD };
  const hits = (b, x, y, v) => !!b && x + v > b.l && x - v < b.r && y + v > b.t && y - v < b.b;
  const sndEl = hero.querySelector('.sound-toggle'), sb = sndEl && sndEl.getBoundingClientRect();   // the Sound switch, top right
  const snd = sb && sb.width && { l: sb.left - R.left - PAD * 2, r: sb.right - R.left + PAD * 2, t: sb.top - R.top - PAD * 2, b: sb.bottom - R.top + PAD * 2 };
  const onHi = (x, y, z) => { const v = VIS * z; return hits(hi, x, y, v) || hits(hint, x, y, v) || hits(snd, x, y, v); };
  const free = (x, y, z) => {                                         // x, y: centre. Keep off her face and the headline, and apart from each other
    if (onFace(x, y, 1.1, z)) return false;
    if (onHi(x, y, z)) return false;
    return placed.every(p => Math.hypot(p.x - x, p.y - y) > S * .35 * (p.z + z));
  };
  // one caption for all of them: beside the hovered sticker, on the side of it with more room, centred on its art
  const tip = document.createElement('p'); tip.className = 'peel-tip'; tip.setAttribute('aria-hidden', 'true'); hero.appendChild(tip);
  let tipFor = null;
  const showTip = (box, name, z) => {
    const h = hero.getBoundingClientRect(), m = box.getBoundingClientRect(), cx = m.left + m.width / 2 - h.left, cy = m.top + m.height / 2 - h.top;
    // the art's own left and right edges (its opaque pixels), so the words sit just past the sticker however wide it is
    let aL = m.left - h.left + m.width * .15, aR = m.right - h.left - m.width * .15;
    try {
      const c = box.querySelector('canvas'), o = document.createElement('canvas'); o.width = c.width; o.height = c.height;
      const x = o.getContext('2d'); x.drawImage(c, 0, 0); const d = x.getImageData(0, 0, o.width, o.height).data;
      let l = o.width, r = -1;
      for (let y = 0; y < o.height; y += 2) for (let i = 0; i < o.width; i++) if (d[(y * o.width + i) * 4 + 3] > 40) { if (i < l) l = i; if (i > r) r = i; }
      if (r > l) { const k = m.width / o.width; aL = m.left - h.left + l * k; aR = m.left - h.left + r * k; }
    } catch (e) {}
    const GAP = 8;
    tip.textContent = NOTE[name];
    // the side that keeps the words off the other stickers and inside the fold wins; on a tie, the roomier half
    const tw = tip.offsetWidth, th = tip.offsetHeight, others = [...hero.querySelectorAll('.peel')].filter(o => o !== box).map(o => { const q = o.getBoundingClientRect(), k = .15 * q.width; return { l: q.left - h.left + k, r: q.right - h.left - k, t: q.top - h.top + k, b: q.bottom - h.top - k }; });
    const cost = l => { const r = l + tw, t = cy - th / 2, b = cy + th / 2; let c = Math.max(0, -l) * 50 + Math.max(0, r - W) * 50; others.forEach(o => { c += Math.max(0, Math.min(r, o.r) - Math.max(l, o.l)) * Math.max(0, Math.min(b, o.b) - Math.max(t, o.t)); }); return c; };
    const cr = cost(aR + GAP), cl = cost(aL - GAP - tw), right = cr < cl || (cr === cl && cx < W / 2);
    tip.classList.toggle('left', !right);
    tip.style.left = (right ? aR + GAP : aL - GAP) + 'px'; tip.style.top = cy + 'px';
    tip.classList.add('on'); tipFor = box;
  };
  const hideTip = box => { if (!box || tipFor === box) { tip.classList.remove('on'); tipFor = null; } };
  LIST.forEach(([file, name], i) => {
    const z = SCALE[name] || 1, SZ = Math.round(S * z);
    let x = W * .15, y = H * .2, best = -1;                          // random tries; if the fold is crowded keep the roomiest spot found
    for (let t = 0; t < 600; t++) {
      const m = VIS * z * 1.12, cx = rnd(m, W - m), cy = rnd(m, H - m);   // the whole art stays on screen
      if (free(cx, cy, z)) { x = cx; y = cy; break; }
      const room = Math.min(...placed.map(p => Math.hypot(p.x - cx, p.y - cy)), 1e9);
      if (room > best && !onHi(cx, cy, z) && !onFace(cx, cy, .8, z)) { best = room; x = cx; y = cy; }
    }
    placed.push({ x, y, z });
    const box = document.createElement('div');
    box.className = 'peel' + (reduce ? '' : ' pop'); box.setAttribute('role', 'img'); box.setAttribute('aria-label', name + ' sticker: drag an edge to peel it off, then place it anywhere');
    box.style.cssText = `left:${x - SZ / 2}px;top:${y - SZ / 2}px;width:${SZ}px;height:${SZ}px;animation-delay:${.25 + i * .1}s;transform:rotate(${rnd(-9, 9).toFixed(1)}deg)`;
    box.dataset.sticker = name;
    hero.insertBefore(box, hero.querySelector('.portrait'));
    const mount = () => mountPeelSticker(box, { image: pic(file), background: '#00000000', caption: '', backText: 'rithika', size: 82, border: 20, autoPeel: false });
    if (PRE[pic(file)]) mount();
    else { box.style.visibility = 'hidden'; want[file].then(() => { box.style.visibility = ''; mount(); }); }   // a very slow picture: its sticker waits for it rather than showing the stand-in
    box.setAttribute('aria-label', name + ' sticker, ' + NOTE[name] + '. Drag an edge to peel it off, then place it anywhere');
    box.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !box.classList.contains('lifted')) showTip(box, name, z); });
    box.addEventListener('pointerleave', () => hideTip(box));
    box.addEventListener('animationend', e => { if (e.animationName === 'peel-pop') box.classList.remove('pop'); });

    let start = null, carry = null;
    const put = (px, py) => { box.style.left = clamp(px, -SZ * .2, W - SZ * .8) + 'px'; box.style.top = clamp(py, -SZ * .2, H - SZ * .8) + 'px'; };
    box.addEventListener('pointerdown', e => { if (e.button === 0) { start = { x: e.clientX, y: e.clientY, id: e.pointerId }; box.style.zIndex = ++top; } }, true);
    addEventListener('pointermove', e => {
      const h = hero.getBoundingClientRect();
      if (carry) { put(e.clientX - h.left - carry.dx, e.clientY - h.top - carry.dy); const m = box.getBoundingClientRect(); dispatchEvent(new CustomEvent('sticker:move', { detail: { name, box, x: m.left + m.width / 2 - h.left, y: m.top + m.height / 2 - h.top } })); return; }
      if (!start || e.pointerId !== start.id || Math.hypot(e.clientX - start.x, e.clientY - start.y) < LIFT) return;
      const r = box.getBoundingClientRect();                          // peeled completely: let the flap go flat, then carry the whole sticker
      dispatchEvent(new PointerEvent('pointercancel', { pointerId: start.id, bubbles: true }));
      carry = { dx: e.clientX - r.left, dy: e.clientY - r.top, from: { left: box.style.left, top: box.style.top } }; box.classList.add('lifted'); hideTip(box);
      dispatchEvent(new CustomEvent('sticker:lift', { detail: { name, box } }));
    });
    const end = () => {
      start = null; if (!carry) return; const from = carry.from; carry = null; box.classList.remove('lifted'); box.classList.add('set'); setTimeout(() => box.classList.remove('set'), 460);
      { const q = box.getBoundingClientRect(), h0 = hero.getBoundingClientRect(), cx = q.left + q.width / 2 - h0.left, cy = q.top + q.height / 2 - h0.top, v = VIS * z;
        for (const b of [hint, snd]) if (hits(b, cx, cy, v)) {                // landed on a button: it slides off, up from the foot or down from the corner
          const ny = b === hint ? b.t - v - SZ / 2 : b.b + v - SZ / 2;
          box.style.transition = 'top .35s cubic-bezier(.3,.7,.4,1)'; box.style.top = ny + 'px'; setTimeout(() => (box.style.transition = ''), 400);
        } }
      const m = box.getBoundingClientRect(), h = hero.getBoundingClientRect();
      dispatchEvent(new CustomEvent('sticker:drop', { detail: { name, box, from, x: m.left + m.width / 2 - h.left, y: m.top + m.height / 2 - h.top } }));
    };
    addEventListener('pointerup', end); addEventListener('blur', end); addEventListener('pointercancel', e => { if (carry && e.isTrusted) end(); });
  });
}
