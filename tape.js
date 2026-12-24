// Two strips of gold tape stuck over a hidden line each (one above her face, one below), drawn in WebGL so they can really peel.
// Press near an end of a tape and pull along it: that end lifts and curls back over itself while the peel line travels towards the other end; the words underneath
// show in the wake of the peel line. Let go early and the tape rolls smoothly back down and sticks again; pull past a third and it comes away, lifts off the page and is gone.
// When both are gone the page announces "tape:cleared"; only then does a scroll start the wink and the sparkle (site-intro.js). A scroll before that makes the tapes lift a corner.
//
// How the peel is built (a classic "curl around a cylinder"): the strip is a grid mesh. For each vertex, s = (distance of the peel line) - (distance of the vertex from the grabbed end).
//   s <= 0   the vertex is still stuck: it stays flat.
//   0 < s    it has come off: it follows an arc of radius R (lifting off the surface, turning back through ~140 degrees) and then runs straight on, up and back.
// The peel line is tilted a little across the strip's width, so the tape peels from a corner like real tape. The geometry is rebuilt every frame (a few thousand vertices).
// The front is gold (a canvas texture, lit by a small soft-box environment so the curl catches light); the underside is the plain adhesive side. Torn ends are an alpha cut-out.
// Motion is critically smoothed (frame-rate independent), never stepped: pull, release, finish and the first laying-down of each tape all share one clock.
// Reduced motion: no laying-down, no hints; peeling still works and a finished tape simply vanishes. No WebGL: the words are shown and the page opens as soon as it is scrolled.
import * as THREE from 'three';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const eio = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const eout = t => 1 - Math.pow(1 - t, 3);

const hero = document.getElementById('intro');
const roots = [...document.querySelectorAll('.mystery')];
let cleared = false;
const announce = () => { if (!cleared) { cleared = true; dispatchEvent(new Event('tape:cleared')); } };

function noGL() { if (hero) hero.classList.add('no-gl'); roots.forEach(r => r.classList.add('revealed')); announce(); }

let renderer = null;
if (hero && roots.length) { try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' }); } catch (e) { renderer = null; } }
if (!renderer) noGL(); else boot();

function boot() {
  const canvas = renderer.domElement; canvas.className = 'tape-gl'; canvas.setAttribute('aria-hidden', 'true'); hero.appendChild(canvas);
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(20, 1, 10, 6000);
  const D = 1700;   // camera distance: far enough that perspective is gentle, close enough that a lifted end reads as nearer
  let VW = 1, VH = 1;
  function resize() {
    const r = hero.getBoundingClientRect(); VW = Math.max(1, r.width); VH = Math.max(1, r.height);
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.setSize(VW, VH, false);
    camera.aspect = VW / VH; camera.fov = 2 * Math.atan(VH / 2 / D) * 180 / Math.PI; camera.updateProjectionMatrix();
    camera.position.set(VW / 2, VH / 2, D); camera.lookAt(VW / 2, VH / 2, 0);
  }

  // a small soft-box studio to reflect (no downloads): dark room with a few bright panels
  const envC = document.createElement('canvas'); envC.width = 1024; envC.height = 512; const e = envC.getContext('2d');
  const g = e.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#5a4620'); g.addColorStop(.5, '#a88a45'); g.addColorStop(1, '#1c1408'); e.fillStyle = g; e.fillRect(0, 0, 1024, 512);
  [[120, 60, 260, 90, '#fff6d8'], [520, 40, 300, 70, '#ffffff'], [820, 120, 160, 200, '#ffe9a6'], [330, 250, 200, 60, '#fff0c4'], [20, 230, 90, 180, '#ffd98a']].forEach(([x, y, w, h, c]) => { const rg = e.createLinearGradient(x, y, x, y + h); rg.addColorStop(0, c); rg.addColorStop(1, 'rgba(255,230,160,.25)'); e.fillStyle = rg; e.fillRect(x, y, w, h); });
  const envTex = new THREE.CanvasTexture(envC); envTex.mapping = THREE.EquirectangularReflectionMapping; envTex.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromEquirectangular(envTex).texture; envTex.dispose(); pm.dispose();
  scene.environment = env;
  const key = new THREE.DirectionalLight(0xffffff, 1.1); key.position.set(-300, 500, 900); scene.add(key);
  scene.add(new THREE.AmbientLight(0xffffff, .25));

  // the tape's two faces as canvas textures: torn ends are transparent
  const TW = 1024, TH = 192, JAG = 60;
  function tornPath(c, seed) {
    let s = seed; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    c.beginPath(); c.moveTo(0, 0);
    let y = 0; const leftX = []; while (y < TH) { leftX.push([JAG * .25 + rnd() * JAG, y]); y += 8 + rnd() * 12; }
    leftX.forEach(([x, yy]) => c.lineTo(x, yy)); c.lineTo(JAG * .5, TH); c.lineTo(TW - JAG * .5, TH);
    const rightX = []; y = TH; while (y > 0) { rightX.push([TW - JAG * .25 - rnd() * JAG, y]); y -= 8 + rnd() * 12; }
    rightX.forEach(([x, yy]) => c.lineTo(x, yy)); c.lineTo(TW - JAG * .5, 0); c.closePath();
  }
  function face(front, seed) {
    const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH; const c = cv.getContext('2d');
    tornPath(c, seed); c.save(); c.clip();
    if (front) {
      const gr = c.createLinearGradient(0, 0, TW, TH * 3); [[0, '#fff3bd'], [.28, '#e6c15a'], [.55, '#b8861c'], [.8, '#f1d77c'], [1, '#a8761a']].forEach(([o, col]) => gr.addColorStop(o, col)); c.fillStyle = gr; c.fillRect(0, 0, TW, TH);
      const sh = c.createLinearGradient(0, 0, 0, TH); sh.addColorStop(0, 'rgba(255,255,255,.45)'); sh.addColorStop(.4, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(60,35,0,.2)'); c.fillStyle = sh; c.fillRect(0, 0, TW, TH);
      c.fillStyle = 'rgba(255,255,255,.14)'; for (let x = 90; x < TW; x += 150) c.fillRect(x, 0, 7, TH);
    } else {
      const gr = c.createLinearGradient(0, 0, TW, 0); gr.addColorStop(0, '#a9893f'); gr.addColorStop(.5, '#c9a95a'); gr.addColorStop(1, '#a9893f'); c.fillStyle = gr; c.fillRect(0, 0, TW, TH);
      c.fillStyle = 'rgba(70,50,10,.10)'; for (let x = 0; x < TW; x += 5) c.fillRect(x, 0, 2, TH);
    }
    c.restore();
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }

  const SX = 150, SY = 6, TILT = .42, AM = 2.95, sinA = Math.sin(AM), cosA = Math.cos(AM);
  const FRONT = face(true, 41), BACK = face(false, 41);   // one pair of textures for every sticker
  const tapes = roots.map((root, idx) => {
    const el = root.querySelector('.tape');
    const geo = new THREE.PlaneGeometry(1, 1, SX, SY), n = geo.attributes.position.count;
    const uvU = new Float32Array(n), vv = new Float32Array(n);
    for (let i = 0; i < n; i++) { uvU[i] = geo.attributes.uv.getX(i); vv[i] = geo.attributes.position.getY(i); }
    const fm = new THREE.MeshStandardMaterial({ map: FRONT, metalness: .5, roughness: .38, envMapIntensity: 1.7, emissive: 0xffffff, emissiveIntensity: .3, alphaTest: .5, transparent: true, side: THREE.FrontSide });
    fm.emissiveMap = fm.map;
    const bm = new THREE.MeshStandardMaterial({ map: BACK, metalness: .4, roughness: .5, envMapIntensity: 1.1, emissive: 0x6b5520, emissiveIntensity: .25, alphaTest: .5, transparent: true, side: THREE.BackSide });
    const front = new THREE.Mesh(geo, fm), back = new THREE.Mesh(geo, bm); front.frustumCulled = back.frustumCulled = false;
    const grp = new THREE.Group(); grp.add(front, back); scene.add(grp);
    const T = { root, el, geo, uvU, vv, fm, bm, grp, w: 1, h: 1, cx: 0, cy: 0, ang: 0, dir: idx % 2 ? -1 : 1,
      c: 0, target: 0, R: 10, phase: 'enter', t0: performance.now() + 300 + idx * 230, cFrom: 0, op: 0, fly: 0, touched: false, hint: 0, nextHint: performance.now() + 6000 + idx * 900 };
    if (reduce) { T.phase = 'idle'; T.op = 1; }
    return T;
  });

  function layout(T) {
    const cr = canvas.getBoundingClientRect(), r = T.el.getBoundingClientRect();
    T.w = T.el.offsetWidth; T.h = T.el.offsetHeight; T.cx = r.left + r.width / 2 - cr.left; T.cy = r.top + r.height / 2 - cr.top;
    const m = new DOMMatrixReadOnly(getComputedStyle(T.root).transform); T.ang = Math.atan2(m.b, m.a);
    T.axis = { x: Math.cos(T.ang), y: Math.sin(T.ang) };
  }
  function build(T) {
    const { w, h, dir, c, R, uvU, vv } = T, pos = T.geo.attributes.position, arc = R * AM, Xm = -R * sinA, Zm = R * (1 - cosA);
    for (let i = 0; i < uvU.length; i++) {
      const U = dir > 0 ? uvU[i] * w : (1 - uvU[i]) * w, cv = c + vv[i] * h * TILT, s = cv - U;
      let X, Z;
      if (s <= 0) { X = U; Z = 0; }
      else if (s < arc) { const th = s / R; X = cv - R * Math.sin(th); Z = R * (1 - Math.cos(th)); }
      else { const t = s - arc; X = cv + Xm - t * cosA; Z = Zm + t * sinA; }
      pos.setXYZ(i, dir > 0 ? X - w / 2 : w / 2 - X, vv[i] * h, Z);
    }
    pos.needsUpdate = true; T.geo.computeVertexNormals();
  }

  // interaction ------------------------------------------------------------------------------------------------------------------------------------------
  tapes.forEach(T => {
    let p0 = null, grabbed = false, lastD = 0, lastT = 0, vel = 0;
    const proj = (e, inward) => ((e.clientX - p0.x) * T.axis.x + (e.clientY - p0.y) * T.axis.y) * inward;
    T.el.addEventListener('pointerdown', e => {
      if (T.phase === 'finish' || T.phase === 'fly' || T.phase === 'done') return; e.preventDefault(); T.el.setPointerCapture(e.pointerId);
      layout(T); const along = (e.clientX - (T.cx + canvas.getBoundingClientRect().left)) * T.axis.x + (e.clientY - (T.cy + canvas.getBoundingClientRect().top)) * T.axis.y;
      T.dir = along < 0 ? 1 : -1; p0 = { x: e.clientX, y: e.clientY }; grabbed = true; T.phase = 'drag'; T.touched = true; T.el.classList.add('drag'); lastD = 0; lastT = performance.now(); vel = 0; T.hint = 0;
      T.base = T.c;
    });
    T.el.addEventListener('pointermove', e => {
      if (!grabbed) return; const inward = T.dir > 0 ? 1 : -1, d = Math.max(0, proj(e, inward)) * 1.05 + (T.base || 0), now = performance.now();
      T.target = Math.min(T.w * 1.1, d); const dt = Math.max(1, now - lastT); vel = vel * .7 + (d - lastD) / dt * .3; lastD = d; lastT = now;
    });
    const up = () => { if (!grabbed) return; grabbed = false; T.el.classList.remove('drag'); (T.c > T.w * .3 || vel > .9) ? startFinish(T) : (T.phase = 'back', T.target = 0); };
    T.el.addEventListener('pointerup', up); T.el.addEventListener('pointercancel', up); T.el.addEventListener('lostpointercapture', up);
    addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('blur', up);   // however the press ends, the sticker is never left half-peeled
    T.el.addEventListener('keydown', ev => { if ((ev.key === 'Enter' || ev.key === ' ') && T.phase !== 'finish' && T.phase !== 'fly' && T.phase !== 'done') { ev.preventDefault(); ev.stopPropagation(); T.dir = 1; T.touched = true; startFinish(T); } });
  });
  function startFinish(T) { T.phase = 'finish'; T.t0 = performance.now(); T.cFrom = T.c; T.root.classList.add('revealed'); T.el.classList.remove('drag'); }
  addEventListener('tape:nudge', () => tapes.forEach(T => { if (T.phase === 'idle') T.hint = performance.now(); }));

  // the clock ---------------------------------------------------------------------------------------------------------------------------------------------
  let last = performance.now(), running = false, visible = true;
  const Rof = (c, w) => 3.5 + 9 * (1 - Math.exp(-c / (w * .3)));
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    let anyLive = false;
    tapes.forEach(T => {
      if (T.phase === 'done') { T.grp.visible = false; return; } anyLive = true;
      layout(T);
      if (T.phase === 'enter') {   // the tape is laid down from one end: it starts peeled right off and rolls onto the page
        const t = clamp((now - T.t0) / 1100); T.c = (1 - eio(t)) * T.w * 1.12; T.op = smooth(0, .12, t); if (t >= 1) { T.phase = 'idle'; T.c = 0; T.op = 1; }
      } else if (T.phase === 'drag' || T.phase === 'back') {
        const k = 1 - Math.exp(-dt * (T.phase === 'drag' ? 16 : 9)); T.c += (T.target - T.c) * k;
        if (T.phase === 'back' && T.c < .4) { T.c = 0; T.phase = 'idle'; }
      } else if (T.phase === 'finish') {
        const t = clamp((now - T.t0) / (reduce ? 1 : 780)); T.c = T.cFrom + (T.w * 1.2 - T.cFrom) * eio(t); if (t >= 1) { T.phase = 'fly'; T.t0 = now; }
      } else if (T.phase === 'fly') {
        const t = clamp((now - T.t0) / (reduce ? 1 : 650)); T.fly = eout(t); T.op = 1 - smooth(.15, 1, t); if (t >= 1) { T.phase = 'done'; T.el.classList.add('gone'); T.grp.visible = false; if (tapes.every(x => x.phase === 'done')) announce(); return; }
      } else if (T.phase === 'idle') {   // a hint: now and then a corner lifts a little (also the reply to a scroll that came too early)
        if (!T.touched && !reduce && now > T.nextHint) { T.hint = now; T.nextHint = now + 5200; }
        const th = T.hint ? clamp((now - T.hint) / 900) : 1; T.c = T.hint && th < 1 ? Math.max(9, T.w * .07) * Math.sin(Math.PI * th) * (1 - th * .25) : 0; if (th >= 1) T.hint = 0;
      }
      T.R = T.phase === 'idle' && T.hint ? 3 : Rof(T.c, T.w);
      build(T);
      const fl = T.fly;   // after it is off the page it keeps going: up, away from the peel, turning a little
      T.grp.position.set(T.cx + fl * T.w * .25 * (T.dir > 0 ? 1 : -1), VH - T.cy + fl * 46, fl * 70);
      T.grp.rotation.set(0, 0, -T.ang + fl * .35 * (T.dir > 0 ? -1 : 1));
      T.fm.opacity = T.bm.opacity = T.op;
    });
    renderer.render(scene, camera);
    if (anyLive && visible) requestAnimationFrame(frame); else running = false;
  }
  const wake = () => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } };
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) wake(); }).observe(hero);
  new ResizeObserver(() => { resize(); wake(); }).observe(hero);
  resize(); (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => { resize(); wake(); });
  wake();
}
