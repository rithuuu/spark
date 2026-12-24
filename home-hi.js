// Second fold: her waving "hi" in the bottom right corner, with the same blink as the hero portrait (portrait3d.js):
// every 2.6 to 6.2 s, sometimes twice in a row; the lids fall fast and accelerate, hold a moment, and rise slower, easing out.
// Now and then she waves: the hand swings on its wrist, to the right and back across to the left, a couple of times, then settles.
// The picture is drawn on a canvas in three layers, all in picture px: the picture (fold2-hi-plate, the cheek under the thumb continued),
// the lids of a blink (painted over each measured eye opening), and the hand on its own (fold2-hi-hand, cut out of the same picture), turned
// about its wrist. So nothing behind the hand is ever uncovered, the hair around it bends with it: each pixel near the hand is taken from
// the picture turned by the hand's angle times its weight in fold2-hi-warp (1 wherever the hand can sweep, easing to 0 beyond, 0 on the face).
// The whole corner also hovers gently (indie.css).
(() => {
  const SRC = 'assets/expressions/fold2-hi-plate.webp', HAND = { src: 'assets/expressions/fold2-hi-hand.png', x: 712, y: 649, pivot: [818, 930] };   // where the hand sprite sits, and the wrist it turns on
  const WARP = { src: 'assets/expressions/fold2-hi-warp.png', x: 622, y: 584 };   // the bend weights, and where their box sits
  const WAVE = { every: [4500, 8500], ms: 1700, swings: 2, deg: 13 };   // how often she waves (ms), how long a wave lasts, how many back-and-forths, how far the hand tips (degrees)
  const BLINK = { min: 2600, max: 6200, close: 55, hold: 20, open: 80, double: 0.18 };   // ms, the hero portrait's values
  // each eye opening (inside the liner): its top and bottom edges as x -> y, from one corner to the other
  const EYES = [
    { top: [[279, 508], [290, 497], [310, 492], [340, 490], [370, 490], [395, 494], [415, 505], [430, 525], [445, 556], [455, 588], [462, 616]],
      bot: [[279, 508], [290, 545], [305, 580], [330, 600], [360, 607], [400, 611], [430, 613], [462, 616]] },
    { top: [[572, 618], [580, 590], [592, 557], [605, 530], [625, 507], [650, 497], [680, 493], [710, 494], [740, 497], [760, 500], [771, 505]],
      bot: [[572, 618], [610, 614], [650, 611], [690, 606], [720, 597], [745, 582], [760, 560], [768, 535], [771, 505]] },
  ];
  const box = document.getElementById('homeHi');
  if (!box) return;
  // she is drawn once, off screen, and copied onto the second fold's face (from the third fold on, only her coffee face is shown: below)
  const faces = [...document.querySelectorAll('.hi-face')].map(el => ({ el, cv: el.querySelector('canvas'), g: el.querySelector('canvas').getContext('2d'), on: false, popped: false }));
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024;
  const g = cv.getContext('2d', { willReadFrequently: true }), img = new Image(), hand = new Image(), warp = new Image();
  let src = null, wt = null, out = null, ww = 0, wh = 0;            // the picture's pixels and the weights over the bend box
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const at = (pts, x) => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0 || 1); } return pts[pts.length - 1][1]; };
  let lid = [];                                                      // per eye: the lid colours, sampled from the picture
  let loaded = 0;
  const ready = () => { if (++loaded < 3) return;
    ww = warp.width; wh = warp.height;
    g.drawImage(warp, 0, 0); const wd = g.getImageData(0, 0, ww, wh).data; wt = new Float32Array(ww * wh); for (let k = 0; k < wt.length; k++) wt[k] = wd[k * 4] / 255;
    g.clearRect(0, 0, 1024, 1024); g.drawImage(img, 0, 0, 1024, 1024);
    src = g.getImageData(0, 0, 1024, 1024).data; out = g.createImageData(ww, wh);
    const px = (x, y) => g.getImageData(x, y, 1, 1).data;
    const avg = (pts) => { let r = 0, gg = 0, b = 0; for (const [x, y] of pts) { const d = px(x, y); r += d[0]; gg += d[1]; b += d[2]; } return `rgb(${r / pts.length | 0},${gg / pts.length | 0},${b / pts.length | 0})`; };
    // the skin under each eye, which the lid blends into at the lash line
    lid = EYES.map((e, i) => {
      const xs = [0, 1, 2, 3].map(k => e.top[0][0] + (e.top[e.top.length - 1][0] - e.top[0][0]) * (k + .5) / 4 | 0);
      return { skin: avg(xs.map(x => [x, 636])) };
    });
    draw(0, 0, true);
    if (!reduce.matches) { nextBlink = performance.now() + 1800; nextWave = performance.now() + 1500; tick(); }
  };
  img.onload = hand.onload = warp.onload = ready;
  img.src = SRC; hand.src = HAND.src; warp.src = WARP.src;

  function draw(b, deg = 0, all = false) {                          // b: 0 open .. 1 shut; deg: how far the hand is tipped (+ = to her left, the right of the picture)
    g.clearRect(0, 0, 1024, 1024); g.drawImage(img, 0, 0, 1024, 1024);
    if (Math.abs(deg) > .01) bend(deg * Math.PI / 180);
    if (b > .002) lids(b);
    const [px, py] = HAND.pivot;
    g.save(); g.translate(px, py); g.rotate(deg * Math.PI / 180); g.drawImage(hand, HAND.x - px, HAND.y - py); g.restore();
    for (const f of faces) if (all || f.on) { f.g.clearRect(0, 0, f.cv.width, f.cv.height); f.g.drawImage(cv, 0, 0, f.cv.width, f.cv.height); }   // copy her onto each face on screen
  }
  function bend(th) {                                               // the hair around the hand, turned with it (inverse map, nearest pixel)
    const [px, py] = HAND.pivot, d = out.data;
    for (let j = 0; j < wh; j++) {
      const Y = WARP.y + j - py;
      for (let i = 0; i < ww; i++) {
        const o = (j * ww + i) * 4, w = wt[j * ww + i], X = WARP.x + i - px;
        let sx = WARP.x + i, sy = WARP.y + j;
        if (w > 0) { const a = -th * w, a2 = a * a, c = 1 - a2 / 2 + a2 * a2 / 24, s = a - a2 * a / 6; sx = Math.round(px + c * X - s * Y); sy = Math.round(py + s * X + c * Y); if (sx < 0) sx = 0; else if (sx > 1023) sx = 1023; if (sy < 0) sy = 0; else if (sy > 1023) sy = 1023; }
        const q = (sy * 1024 + sx) * 4; d[o] = src[q]; d[o + 1] = src[q + 1]; d[o + 2] = src[q + 2]; d[o + 3] = src[q + 3];
      }
    }
    g.putImageData(out, WARP.x, WARP.y);
  }
  function lids(b) { paintLids(g, EYES, lid.map(l => l.skin), b); }
  const paintLids = (...args) => window.FaceBlink.paintLids(...args);   // the lids are shared with every face on the site (face-blink.js)

  // one clock for both: frames are drawn only while a blink or a wave is under way; in between, a timer waits for the next one
  let visible = false, running = false, timer = 0, nextBlink = 0, nextWave = 0, bl = null, wv = null;
  const rnd = ([a, b]) => a + Math.random() * (b - a);
  function blinkAmount(now) {
    if (!bl) return 0;
    const p = now - bl.t0, { cl, ho, op } = bl;
    if (p >= cl + ho + op) { bl = null; nextBlink = now + (Math.random() < BLINK.double ? 110 + Math.random() * 70 : rnd([BLINK.min, BLINK.max])); return 0; }
    return p < cl ? (p / cl) ** 2 : p < cl + ho ? 1 : Math.pow(1 - (p - cl - ho) / op, 2.2);   // falls fast and accelerates; rises slower, easing out
  }
  function waveAngle(now) {
    if (!wv) return 0;
    const p = (now - wv.t0) / WAVE.ms;
    if (p >= 1) { wv = null; nextWave = now + rnd(WAVE.every); return 0; }
    const env = Math.sin(Math.PI * p) ** .7;                          // eases in, peaks, eases out
    return WAVE.deg * wv.k * env * Math.sin(2 * Math.PI * WAVE.swings * p);   // starts toward the right, then sweeps across to the left
  }
  function frame(now) {
    if (!bl && now >= nextBlink) { const k = .85 + Math.random() * .35; bl = { t0: now, cl: BLINK.close * k, ho: BLINK.hold * k, op: BLINK.open * k }; }   // no two blinks alike
    if (!wv && now >= nextWave) wv = { t0: now, k: .85 + Math.random() * .3 };
    draw(blinkAmount(now), waveAngle(now));
    if (bl || wv) requestAnimationFrame(frame); else { running = false; tick(); }
  }
  function tick() {                                                  // sleep until the next blink or wave is due (and only run while she is on screen)
    clearTimeout(timer);
    if (reduce.matches) return;
    timer = setTimeout(() => { if (running) return; if (visible) { running = true; requestAnimationFrame(frame); } else { nextBlink = Math.max(nextBlink, performance.now() + 600); nextWave = Math.max(nextWave, performance.now() + 900); tick(); } },
      Math.max(16, Math.min(nextBlink, nextWave) - performance.now()));
  }
  // a face pops in the first time its fold comes into view: from nothing, it overshoots a little and settles, with a small turn
  const POP = [{ transform: 'scale(0) rotate(-14deg)', opacity: 0 }, { transform: 'scale(1.14) rotate(4deg)', opacity: 1, offset: .55 }, { transform: 'scale(.95) rotate(-1.5deg)', offset: .78 }, { transform: 'scale(1) rotate(0)', opacity: 1 }];
  const pop = f => { if (f.popped) return; f.popped = true; f.el.classList.remove('waiting'); if (!reduce.matches) f.cv.animate(POP, { duration: 760, easing: 'cubic-bezier(.3,.7,.4,1)' }); };
  // the second fold's face comes out of the wink: when the sparkle's gold covers the screen she is there, big, at the sparkle, and she
  // shrinks away from it down into her corner, then pops into place
  const root = document.documentElement, home = faces.find(f => f.el === box), introOn = root.classList.contains('intro-on') && !reduce.matches;
  faces.forEach(f => { if (!reduce.matches) f.el.classList.add('waiting'); });
  if (introOn) {
    home.popped = true;                                              // the intro plays her entrance instead of the ordinary pop
    addEventListener('intro:peak', () => requestAnimationFrame(() => {
      const r = home.cv.getBoundingClientRect(), o = window.Portrait && window.Portrait.sparkle && window.Portrait.sparkle.o;
      const sx = o && isFinite(o.x) ? o.x : innerWidth / 2, sy = o && isFinite(o.y) ? o.y : innerHeight / 2;
      const dx = sx - (r.left + r.width / 2), dy = sy - (r.top + r.height * .6), k = Math.max(2.4, Math.min(5, innerHeight * .9 / r.height));
      home.el.classList.remove('waiting'); draw(0, 0, true);
      home.cv.animate([
        { transform: `translate(${dx}px, ${dy}px) scale(${k})`, opacity: 0 },
        { transform: `translate(${dx * .9}px, ${dy * .9}px) scale(${k * .9})`, opacity: 1, offset: .12 },
        { transform: 'translate(0, 0) scale(.88) rotate(-3deg)', offset: .66, easing: 'cubic-bezier(.3,1.6,.5,1)' },
        { transform: 'translate(0, 0) scale(1.1) rotate(2deg)', offset: .84 },
        { transform: 'translate(0, 0) scale(1) rotate(0)', opacity: 1 },
      ], { duration: 1500, easing: 'cubic-bezier(.55,0,.25,1)' });
    }), { once: true });
  }
  const io = new IntersectionObserver(es => {
    for (const en of es) { const f = faces.find(x => x.el === en.target); f.on = en.isIntersecting; if (f.on) { draw(0, 0, true); if (en.intersectionRatio > .5) pop(f); } }
    visible = faces.some(f => f.on);
  }, { threshold: [0, .55] });
  faces.forEach(f => io.observe(f.el));

  // ---- The trip to the third fold ----
  // Leaving the second fold, the waving face hands over to her coffee face, which rides down the screen with your scroll and lands
  // where the travelling face (face-guide.js) picks her up, beside the "Selected work" title. From there FaceGuide carries her on.
  const G = window.FaceGuide;
  if (!G) return;
  const trav = document.createElement('div');
  trav.className = 'hi-travel'; trav.setAttribute('aria-hidden', 'true');
  trav.innerHTML = '<canvas width="400" height="400"></canvas>';
  document.body.appendChild(trav);
  const coffee = window.FaceBlink.face('coffee', [trav.querySelector('canvas')]);   // she blinks like every other face
  const homeCv = box.querySelector('canvas');
  const docBox = el => { let x = 0, y = 0, n = el; while (n) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } return { x, y, w: el.offsetWidth, h: el.offsetHeight }; };
  const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
  const smooth = (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
  let state = '', rest = G.rest();
  function place() {
    const intro = root.classList.contains('intro-on') || root.classList.contains('opening'), vh = innerHeight;
    const start = box.closest('section').offsetTop, end = Math.max(start + 1, G.start());
    const p = intro || reduce.matches ? (reduce.matches ? 1 : 0) : Math.min(1, Math.max(0, (scrollY - start) / (end - start)));
    const mid = p > 0 && p < 1, now = mid ? 'mid' : p >= 1 ? 'end' : 'start';
    if (now !== state) {
      state = now; trav.classList.toggle('on', mid);
      if (mid) { coffee.draw(0); rest = G.rest(); }
      if (!mid) { homeCv.style.opacity = p >= 1 ? '0' : ''; trav.style.opacity = ''; }
    }
    if (!mid) return;
    // in the first stretch of the trip the waving face fades as her coffee face appears in its place, then she travels to FaceGuide's spot
    const h = docBox(box), s = smooth(0, .14, p);
    homeCv.style.opacity = 1 - s; trav.style.opacity = s;
    const e = ease(p), fx = h.x, fy = h.y - start, tx = rest.x, ty = rest.y;
    const x = fx + (tx - fx) * e, y = fy + (ty - fy) * e - Math.sin(Math.PI * p) * vh * .08, size = h.w + (rest.w - h.w) * e;
    trav.style.width = size + 'px';
    trav.style.transform = `translate(${x}px, ${y}px) rotate(${Math.sin(Math.PI * 2 * p) * 7}deg) scale(${(.86 + .14 * s) * (1 + Math.sin(Math.PI * p) * .08)})`;
  }
  let queued = false;
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; place(); }); } }, { passive: true });
  addEventListener('resize', () => { rest = G.rest(); place(); });
  new MutationObserver(place).observe(root, { attributes: true, attributeFilter: ['class'] });
  place();
  window.HomeHi = { blink: () => { nextBlink = 0; tick(); }, wave: () => { nextWave = 0; tick(); }, draw, coffee: b => coffee.draw(b) };   // HomeHi.coffee(1): the coffee face, eyes shut   // console: HomeHi.wave(), HomeHi.blink(), HomeHi.draw(1, 12)
})();
