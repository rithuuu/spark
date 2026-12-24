// Marquee bands behind the portrait: a cream band (tilted -7 degrees, scrolling left) and, over it, a gold band (+5 degrees, scrolling right), both carrying
// the same list as the ticker below the fold (0→1 Product Design, UX Flows, ...), a gold sparkle between the items. They slide in once when the page loads (ease out, the second 0.1 later), then keep scrolling at a constant speed.
// Canvas 2D, drawn in CSS pixels at the size of the first fold; sharp on retina. Paused while the fold is off screen, and still for reduced motion.
const hero = document.querySelector('.bands-sec');   // the top of the work fold, above Selected work
if (hero) {
  const C = { ink: '#0b0b0c', cream: '#f5f2ea', goldDeep: '#b8861c' };
  const SANS = '"Inter Tight", system-ui, sans-serif', SERIF = SANS;
  const canvas = document.createElement('canvas'); canvas.className = 'hero-bands'; canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d'), reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const bez = (x1, y1, x2, y2) => x => { if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1, s = x; for (let i = 0; i < 24; i++) { s = (lo + hi) / 2; const bx = 3 * (1 - s) * (1 - s) * s * x1 + 3 * (1 - s) * s * s * x2 + s * s * s; bx < x ? lo = s : hi = s; } return 3 * (1 - s) * (1 - s) * s * y1 + 3 * (1 - s) * s * s * y2 + s * s * s; };
  const easeOut = bez(0.16, 1, 0.3, 1), clamp01 = v => Math.min(1, Math.max(0, v));
  const ITEMS = ['0→1 Product Design', 'UX Flows', 'User Research', 'Compliance UX', 'Onboarding', 'Sonic Branding'];   // the ticker's own list
  const BANDS = [
    { angle: -7 * Math.PI / 180, dir: -1, delay: 0, fill: () => C.cream, plain: C.ink, dot: C.goldDeep, items: ITEMS },
    { angle: 5 * Math.PI / 180, dir: 1, delay: .1, plain: C.ink, dot: C.ink, items: ITEMS.slice(3).concat(ITEMS.slice(0, 3)),   // starts part-way round, so the two bands never say the same thing in the same place

      fill: ctx => { const g = ctx.createLinearGradient(-900, -60, 900, 60); [[0, '#fff3bd'], [.28, '#e6c15a'], [.55, '#b8861c'], [.8, '#f1d77c'], [1, '#a8761a']].forEach(([o, c]) => g.addColorStop(o, c)); return g; } },
  ];
  let W = 0, H = 0, size = 60, gap = 50, period = [0, 0], parts = [[], []], speed = 70, ready = false;
  const BAND_FONT = '"Atelier", ' + SANS;                           // the site's primary font
  const fontOf = () => `400 ${size}px ${BAND_FONT}`;
  function layout() {
    const r = hero.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    size = Math.max(18, Math.min(32, W * .025)); gap = size * .9; speed = size * 1.15;     // px per second (the type matches .home's --bands-h)
    // seat the bands at the foot of the fold: the gold one's lowest corner just clears the bottom (room for its shadow), the cream one a little above it
    const bh = size * 1.78, ext = a => Math.tan(Math.abs(a)) * W / 2 + bh / 2 / Math.cos(a);
    BANDS[1].y = H - 22 - ext(BANDS[1].angle); BANDS[0].y = BANDS[1].y - size * 1.5;
    ctx.font = fontOf();
    parts = BANDS.map(bd => bd.items.map(t => ctx.measureText(t).width));
    period = parts.map(ws => ws.reduce((a, b) => a + b, 0) + ws.length * gap * 2);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  let t0 = 0;   // the slide-in starts when the section first scrolls into view
  function draw(now) {
    ctx.clearRect(0, 0, W, H);
    const el = reduce.matches ? 1e6 : now - t0, entry = clamp01(el / 1600);
    BANDS.forEach((b, i) => {
      const u = clamp01((entry - b.delay) / .62), slide = (1 - easeOut(u)) * -b.dir * Math.max(W, 900) * 1.4;
      const bh = size * 1.78, span = Math.hypot(W, H) * 1.4;
      const off = reduce.matches ? 0 : ((((el / 1000) * speed * b.dir) % period[i]) + period[i]) % period[i];
      ctx.save(); ctx.translate(W / 2, b.y); ctx.rotate(b.angle); ctx.translate(slide, 0);
      ctx.shadowColor = 'rgba(0,0,0,.65)'; ctx.shadowBlur = 36; ctx.shadowOffsetY = 16;
      ctx.fillStyle = b.fill(ctx); ctx.fillRect(-span / 2, -bh / 2, span, bh);
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.beginPath(); ctx.rect(-span / 2, -bh / 2, span, bh); ctx.clip(); ctx.textBaseline = 'alphabetic';
      const base = size * .33;
      for (let x = -span / 2 - period[i] + off; x < span / 2 + period[i]; x += period[i]) {
        let px = x;
        b.items.forEach((t, k) => {
          ctx.font = fontOf(); ctx.fillStyle = b.plain; ctx.fillText(t, px, base); px += parts[i][k];
          const cx = px + gap, cy = base - size * .3, r = size * .17, n = r * .22;   // the four-point sparkle between items
          ctx.fillStyle = b.dot; ctx.beginPath(); ctx.moveTo(cx, cy - r); ctx.quadraticCurveTo(cx + n, cy - n, cx + r, cy); ctx.quadraticCurveTo(cx + n, cy + n, cx, cy + r); ctx.quadraticCurveTo(cx - n, cy + n, cx - r, cy); ctx.quadraticCurveTo(cx - n, cy - n, cx, cy - r); ctx.fill();
          px += gap * 2;
        });
      }
      ctx.restore();
    });
  }
  let raf = 0, visible = false;
  const loop = now => { if (!t0) t0 = now; draw(now); raf = visible && !reduce.matches ? requestAnimationFrame(loop) : 0; };
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible && ready && !raf) raf = requestAnimationFrame(loop); }).observe(hero);
  new ResizeObserver(() => { if (!ready) return; layout(); draw(performance.now()); }).observe(hero);
  Promise.all([`400 60px "Atelier"`, `400 60px "Inter Tight"`].map(f => document.fonts.load(f))).then(() => document.fonts.ready).catch(() => {}).then(() => {
    ready = true; layout(); hero.prepend(canvas); if (visible && !raf) raf = requestAnimationFrame(loop);
  });
}
