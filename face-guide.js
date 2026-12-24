// From the third fold on, ONE face travels the page with you, changing expression from section to section:
//   Selected work: sipping a coffee, right   ·  About me: singing into a mic, left
//   Experience: hugging a notebook, right    ·  Contact: a thumbs up, left
// Inside a section she rides its side margin, drifting from a fifth of the way down the screen to past the middle as you go through it,
// swaying a little and leaning into the scroll. Between two sections she flies across to the other side on a gentle arc, turning as she
// goes: she shrinks away, changes expression while small, and zooms back in as the next face, so there is never more than one of her on screen.
// She arrives from the second fold: home-hi.js flies the waving face down to where she starts (FaceGuide.start / FaceGuide.rest).
(() => {
  const STOPS = [
    { id: 'work', face: 'coffee', side: 1, label: 'sipping a coffee' },
    { id: 'about', face: 'mic', side: -1, label: 'singing into a microphone' },
    { id: 'experience', face: 'book', side: 1, label: 'hugging a notebook' },
    { id: 'contact', face: 'thumbs', side: -1, label: 'giving a thumbs up' },
  ].map(s => ({ ...s, sec: document.getElementById(s.id) })).filter(s => s.sec && window.FaceBlink);
  if (!STOPS.length) return;
  const A = .2, B = .42, FLY = .5;                                    // where she rides on screen (from A of the way down to A + B), and a flight's length in screens of scroll
  const root = document.documentElement, reduce = matchMedia('(prefers-reduced-motion: reduce)'), narrow = matchMedia('(max-width: 56.25em)');

  const el = document.createElement('div');
  el.className = 'face-guide'; el.setAttribute('role', 'img');
  el.innerHTML = '<div class="fg-in">' + STOPS.map(() => '<canvas width="400" height="400" aria-hidden="true"></canvas>').join('') + '</div>';
  document.body.appendChild(el);
  const inner = el.firstChild, cvs = [...inner.children];
  STOPS.forEach((s, i) => window.FaceBlink.face(s.face, [cvs[i]]));    // each expression blinks like every other face

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => (1 - Math.cos(Math.PI * t)) / 2;               // a gentle in-out: no rush through the middle of a flight
  const smooth = (a, b, t) => { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const docTop = n => { let y = 0; while (n) { y += n.offsetTop; n = n.offsetParent; } return y; };

  let M = null;                                                       // measurements, redone on resize / layout changes
  function measure() {
    const vw = root.clientWidth, vh = innerHeight, w = clamp(vw * .195, 120, 285), gut = Math.max(24, (vw - 1120) / 2), lane = Math.max(gut, w + 20);
    const xs = { 1: vw - lane / 2 - w / 2, '-1': lane / 2 - w / 2 };
    const rows = STOPS.map(s => { const box = s.sec.querySelector('.wrap') || s.sec, top = docTop(box), bot = top + box.offsetHeight;
      const a = top - vh * A, row = { a, b: Math.max(a + 1, bot - vh * (A + B) - w * .6), x: xs[s.side], yA: vh * A, yB: vh * (A + B), top };
      // phones and tablets: Contact has no side margin to spare, so she lands centred on top of it (in the space indie.css leaves above the
      // headline) and scrolls with it, like part of the section
      if (s.id === 'contact' && narrow.matches) { const c = s.sec.querySelector('.box') || box; row.pin = docTop(c); row.x = (vw - w) / 2; }
      return row; });
    // the page ends before the last section can scroll up past her: there she lands level with its content, and stays
    const maxS = Math.max(0, root.scrollHeight - vh), L = rows[rows.length - 1];
    if (L.a > maxS - vh * .5) { L.a = Math.max(0, maxS - 1); L.b = L.a + 1; L.yA = L.yB = clamp(L.top - maxS, vh * A, vh * .6); }
    for (const r of rows) if (r.pin != null) { r.a = Math.min(r.a, Math.max(0, r.pin - vh * .55)); r.yA = r.yB = r.pin - r.a; }   // pinned: where the section's top is on screen as she arrives
    for (let i = 0; i + 1 < rows.length; i++)                         // every flight across is short: half a screen of scroll, ending as the next section arrives
      rows[i].b = Math.max(rows[i].a + 1, rows[i + 1].a - vh * FLY);
    M = { vh, w, rows };
    el.style.width = w + 'px';
  }

  let lastY = scrollY, tilt = 0, raf = 0, shown = false, active = -1;
  function lean() { tilt *= .88; inner.style.setProperty('--tilt', tilt.toFixed(2) + 'deg'); raf = Math.abs(tilt) > .05 ? requestAnimationFrame(lean) : 0; }
  function show(on) { if (on !== shown) { shown = on; el.classList.toggle('on', on); } }
  function setFace(i, mix, j) {                                       // expression i, cross-fading into j by mix
    cvs.forEach((c, k) => c.style.opacity = k === i ? 1 - mix : k === j ? mix : 0);
    const now = mix < .5 ? i : j;
    if (now !== active) { active = now; el.setAttribute('aria-label', 'Illustrated portrait of Rithika ' + STOPS[now].label); }
  }

  function place() {
    if (!M) measure();
    const { vh, rows } = M, s = scrollY, intro = root.classList.contains('intro-on') || root.classList.contains('opening');
    if (intro || s < rows[0].a) { show(false); lastY = s; return; }  // before Selected work, the second fold's trip is showing her
    show(true);
    let x, y, rot = 0, scale = 1, q = 0;
    const n = rows.length;
    let i = n - 1; while (i > 0 && s < rows[i].a) i--;               // the section she belongs to, or has just left
    const r = rows[i];
    if (s <= r.b || i === n - 1) {                                    // riding this section's margin
      q = clamp((s - r.a) / (r.b - r.a), 0, 1);
      x = r.x; y = r.pin != null ? r.pin - s : lerp(r.yA, r.yB, q); setFace(i, 0, i);
    } else {                                                          // flying across to the next section
      const nx = rows[i + 1], t = clamp((s - r.b) / (nx.a - r.b), 0, 1), e = reduce.matches ? Math.round(t) : ease(t);
      x = lerp(r.x, nx.x, e); y = lerp(r.yB, nx.yA, e) - Math.sin(Math.PI * t) * vh * .06;
      rot = Math.sin(Math.PI * t) * 10 * (nx.x > r.x ? 1 : -1);
      // the expression changes by zooming: she shrinks away to a small point as she leaves, swaps to the next face while she is tiny
      // (a short cross-fade, so there is no pop), and zooms back in to full size as the new expression, settling as she lands
      const dip = reduce.matches ? 0 : Math.sin(Math.PI * t) ** 1.3;
      scale = 1 - dip * .84;
      setFace(i, reduce.matches ? Math.round(t) : smooth(.42, .58, t), i + 1); q = 1;
    }
    el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
    inner.style.setProperty('--sway', (Math.sin(q * Math.PI * 3) * 6).toFixed(2) + 'px');
    if (!reduce.matches) { tilt = clamp(tilt + (s - lastY) * .06, -9, 9); if (!raf) raf = requestAnimationFrame(lean); }
    lastY = s;
  }

  let queued = false;
  const later = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; place(); }); } };
  addEventListener('scroll', later, { passive: true });
  addEventListener('resize', () => { measure(); later(); });
  new ResizeObserver(() => { measure(); later(); }).observe(document.body);
  document.fonts && document.fonts.ready.then(() => { measure(); later(); });
  new MutationObserver(later).observe(root, { attributes: true, attributeFilter: ['class'] });
  measure(); place();

  // for the second fold's trip: the scroll where she takes over, and where on screen she is then
  window.FaceGuide = { start: () => (M || (measure(), M)).rows[0].a, rest: () => { measure(); return { x: M.rows[0].x, y: M.vh * A, w: M.w }; }, place };
})();
