const star = document.getElementById('star');
const intro = document.getElementById('intro');
const stage = document.querySelector('.stage');
const sweep = document.getElementById('sweep');
const nav = document.querySelector('.nav');
const outline = new Path2D(document.getElementById('starPath').getAttribute('d'));
const ctx = document.createElement('canvas').getContext('2d');

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const START = 0.16;   // the sparkle starts at 16% of the viewport's shorter side, on her eye
const DONE = 0.78;
const WIPE_FROM = 0.80, WIPE_TO = 0.96;   // the black page closes in over this share of the pinned scroll
const HOLE_START = 120;                  // hole radius, % of the screen half-diagonal
if (reduce) stage.classList.add('reduce');    // share of the pinned scroll at which the gold covers the whole screen
const SHOW = 0.90;    // text and nav stay hidden until the star covers this share of the screen
let startSize, endSize, revealSp, introH, vh;
let target = 0, current = 0, lastO = -1, lastR = -1;

// cubic-bezier(0.65, 0, 0.35, 1) (easeInOutCubic), solved for x then read at y
function easeInOut(t) {
  let lo = 0, hi = 1;
  for (let i = 0; i < 24; i++) {
    const m = (lo + hi) / 2, u = 1 - m;
    (3 * u * u * m * 0.65 + 3 * u * m * m * 0.35 + m * m * m) < t ? lo = m : hi = m;
  }
  const s = (lo + hi) / 2, u = 1 - s;
  return 3 * u * s * s + s * s * s;
}

// Share of the viewport covered by the star at a given on-screen size (uses the real outline)
function coverage(size, vw, vh, n = 36) {
  let hit = 0, total = 0;
  for (let i = 0; i <= n; i++) for (let k = 0; k <= n; k++) {
    const x = (i / n - 0.5) * vw, y = (k / n - 0.5) * vh;
    total++;
    if (ctx.isPointInPath(outline, x / (size / 2) * 100, y / (size / 2) * 100)) hit++;
  }
  return hit / total;
}
// Smallest size whose coverage reaches `share`
function sizeFor(share, vw, vh) {
  let lo = startSize, hi = Math.max(vw, vh) * 40;
  for (let i = 0; i < 28; i++) {
    const mid = (lo + hi) / 2;
    if (coverage(mid, vw, vh) >= share) hi = mid; else lo = mid;
  }
  return hi;
}

function measure() {
  const vw = innerWidth; vh = innerHeight;
  startSize = START * Math.min(vw, vh);
  endSize = sizeFor(1, vw, vh) * 1.04;
  const s90 = sizeFor(SHOW, vw, vh);
  revealSp = clamp(Math.log(s90 / startSize) / Math.log(endSize / startSize), 0, 0.98);
  star.style.width = star.style.height = endSize + 'px';   // fixed box; growth is a composite-only transform
  introH = intro.offsetHeight;
}

function update(p) {
  const sp = clamp(p / DONE, 0, 1);
  const F = window.Face ? window.Face.frame(p) : { ox: 0, oy: 0 };
  const m = clamp(sp / 0.45, 0, 1), travel = 1 - m * m * (3 - 2 * m);   // the sparkle drifts from her eye to the centre as it grows
  // star: transform only. scale runs from startSize/endSize up to 1, log-linear in sp
  star.style.transform = `translate(calc(-50% + ${(F.ox * travel).toFixed(1)}px), calc(-50% + ${(F.oy * travel).toFixed(1)}px)) scale(${Math.pow(endSize / startSize, sp - 1)})`;

  // one soft highlight band crosses the metal while it grows, easing out
  const sw = clamp(p / 0.7, 0, 1);
  sweep.setAttribute('transform', `translate(${-140 + 280 * (1 - Math.pow(1 - sw, 2))} 0) rotate(15)`);

  // headline appears (black on gold) once the star covers 90% of the screen
  const o = clamp((sp - revealSp) / Math.max(0.02, 1 - revealSp), 0, 1);
  if (o !== lastO) { stage.style.setProperty('--o', o); lastO = o; }

  // the black page closes in; letters flip black -> gold at the wipe front
  const d = clamp((p - WIPE_FROM) / (WIPE_TO - WIPE_FROM), 0, 1);
  if (reduce) {
    stage.classList.toggle('drained', p > 0.88);
  } else {
    const r = Math.round(HOLE_START * (1 - easeInOut(d)) * 100) / 100;
    if (r !== lastR) { stage.style.setProperty('--r', r); lastR = r; }
  }

  nav.classList.toggle('is-hidden', sp < revealSp);
  nav.classList.toggle('over-gold', sp >= revealSp && p < 0.86 && scrollY < introH - 70);
}

function onScroll() {
  target = clamp(scrollY / (introH - vh), 0, 1);
  nav.classList.toggle('past', scrollY >= introH - 70);
}

function loop() {
  current += (target - current) * (reduce ? 1 : 0.14);
  if (Math.abs(target - current) < 0.0002) current = target;
  update(current);
  requestAnimationFrame(loop);
}

measure();
onScroll();
current = target;
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', () => { measure(); onScroll(); });
requestAnimationFrame(loop);

// Copy email
const copyBtn = document.getElementById('copyEmail');
copyBtn.addEventListener('click', async () => {
  await navigator.clipboard.writeText('workwithrithika@gmail.com');
  copyBtn.textContent = 'Copied ✓';
  setTimeout(() => (copyBtn.textContent = 'Copy'), 1800);
});

// Scroll reveal for content below the intro
const targets = document.querySelectorAll('.project, .section-head, .about-grid, .timeline li, .contact > *');
targets.forEach(el => el.classList.add('reveal'));
const io = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
}, { threshold: 0.12 });
targets.forEach(el => io.observe(el));

// Cursor-lit project rows
document.querySelectorAll('.project').forEach(p => {
  p.addEventListener('pointermove', e => {
    const r = p.getBoundingClientRect();
    p.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    p.style.setProperty('--my', (e.clientY - r.top) + 'px');
  });
});
