// First fold: an illustrated portrait that follows the pointer, winks on a click, and hands a sparkle to the scroll.
// Sound is synthesised with WebAudio (no files). Browsers only allow audio after a click, key press or tap.

// ---------- customise the portrait here, then reload ----------
const FACE = {
  colors: {
    backdrop: '#176b5f',  // the card behind her
    ink: '#14101c',       // every outline
    skin: '#f0bf8d', skinShade: '#e0a470', ear: '#e9ad78', blush: '#e5705f', freckle: '#c4683e',
    hair: '#5a4b9a', hairBack: '#53458f', hairLight: '#8a7bd0', hairDark: '#3d3273',
    brow: '#2a2140', shadow: '#e8a84f', shadowHi: '#f6d98e', iris: '#0d0a12',
    lip: '#a8435f', nose: '#b5683f',
    gold: '#eab93c', sparkle: '#f5d54c', cream: '#fff8e9', mint: '#6fb5a6'
  },
  show: { clips: true, hoops: true, freckles: true, blush: true, sparkles: true },
  wobble: 1.3              // how hand-inked the outlines are; 0 = ruler-straight
};
(() => {
  const svg = document.getElementById('face');
  for (const k in FACE.colors) svg.style.setProperty('--f-' + k, FACE.colors[k]);
  const byId = { sparkles: 'gSpark' };
  for (const k in FACE.show) {
    const nodes = byId[k] ? [document.getElementById(byId[k])] : svg.querySelectorAll('[data-opt="' + k + '"]');
    nodes.forEach(n => { if (n) n.style.display = FACE.show[k] ? '' : 'none'; });
  }
  // freckles: scattered once, over the cheeks and the nose bridge
  (() => {
    const g = document.getElementById('freck'); if (!g) return;
    let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const spots = [[135, 270, 34, 24, 26], [265, 270, 34, 24, 26], [200, 250, 12, 22, 12]];
    spots.forEach(([cx, cy, rx, ry, n]) => { for (let i = 0; i < n; i++) {
      const a = r() * 6.283, d = Math.sqrt(r()), x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d;
      if (Math.hypot(x - 200, y - 264) < 9 || (y < 247 && Math.abs(x - 200) > 12)) continue;
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('cx', x.toFixed(1)); c.setAttribute('cy', y.toFixed(1)); c.setAttribute('r', (.9 + r() * 1.1).toFixed(2)); c.setAttribute('class', 'f-freck'); g.appendChild(c);
    } });
  })();
  // hand-inked outlines: re-trace every path marked data-w with a slow, uneven wobble, once, at load
  if (FACE.wobble > 0) {
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    svg.querySelectorAll('path[data-w]').forEach(p => {
      try {
        const d0 = p.getAttribute('d'), closed = /z\s*$/i.test(d0.trim()), L = p.getTotalLength();
        if (L < 60) return;
        const n = Math.max(16, Math.round(L / 5)), amp = FACE.wobble * Math.min(1, L / 200);
        const waves = [160, 70, 36].map((w, k) => ({ k: Math.max(1, Math.round(L / w)), ph: rnd() * 6.283, a: [.6, .4, .22][k] }));
        let d = '';
        for (let i = 0; i < n; i++) {
          const s = i / n * L, a = p.getPointAtLength(s), b = p.getPointAtLength(Math.min(L, s + 1));
          let dx = b.x - a.x, dy = b.y - a.y; const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m;
          let o = 0; for (const w of waves) o += w.a * Math.sin(6.283 * w.k * i / n + w.ph);
          d += (i ? 'L' : 'M') + (a.x - dy * o * amp).toFixed(1) + ' ' + (a.y + dx * o * amp).toFixed(1);
        }
        p.setAttribute('d', d + (closed ? 'Z' : ''));
      } catch (e) { /* a path that cannot be measured keeps its drawn shape */ }
    });
  }
})();
(() => {
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement, stage = document.querySelector('.stage');
  const wrap = $('faceWrap'), star = $('star'), twk = $('twk'), hint = $('hint'), hintText = $('hintText'), muteBtn = $('mute');

  history.scrollRestoration = 'manual'; scrollTo(0, 0);
  root.classList.add('locked');                       // the page waits for the first wink

  // ---------- sound ----------
  let ac, master, muted = false;
  function unlock() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      ac = new AC(); master = ac.createGain(); master.gain.value = muted ? 0 : .5; master.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
    return true;
  }
  function tone(freq, at, dur, type, gain, toFreq) {
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (toFreq) o.frequency.exponentialRampToValueAtTime(toFreq, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + .008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .05);
  }
  function noise(at, dur, f0, f1, gain) {
    const len = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(); s.buffer = buf;
    const f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + at;
    f.type = 'bandpass'; f.Q.value = 3; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + dur * .3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t);
  }
  const sfx = {
    hello() { if (!unlock()) return; tone(1046, 0, .5, 'sine', .12); tone(1318, .12, .6, 'sine', .1); },
    wink() {
      if (!unlock()) return;
      tone(620, 0, .1, 'sine', .3, 180);                                      // the pop
      [1568, 1976, 2349, 3136].forEach((f, i) => tone(f, .09 + i * .07, .5, 'triangle', .09));   // sparkle
      noise(.08, .5, 5000, 9000, .05);
    },
    whoosh() { if (!unlock()) return; noise(0, 1.8, 500, 6000, .16); tone(520, 0, 1.6, 'sine', .05, 1560); }
  };
  muteBtn.addEventListener('click', () => {
    muted = !muted; unlock();
    if (master) master.gain.value = muted ? 0 : .5;
    muteBtn.textContent = muted ? 'Sound off' : 'Sound on'; muteBtn.setAttribute('aria-pressed', muted);
  });
  let helloed = false;
  addEventListener('pointerdown', e => { if (!helloed && !e.target.closest('.hit, .hint, .mute')) { helloed = true; sfx.hello(); } }, { passive: true });

  // ---------- the face ----------
  const L = { spark: $('gSpark'), back: $('gBack'), face: $('gFace'), feat: $('gFeat'), fringe: $('gFringe'), shades: $('gShades') };
  const DEPTH = { spark: .2, back: .35, face: .7, feat: 1, fringe: .9, shades: 1 };   // x14px at most
  const all = $('gAll'), pup = [$('pL'), $('pR')], eyes = [$('eyeL'), $('eyeR')], hits = [$('hitL'), $('hitR')];
  const A = reduce ? .5 : 1;
  let tx = 0, ty = 0, cx = 0, cy = 0, winked = false, ox = 0, oy = 0, lastO = 1;

  addEventListener('pointermove', e => {
    const r = wrap.getBoundingClientRect();
    tx = clamp((e.clientX - (r.left + r.width / 2)) / (innerWidth * .5), -1, 1);
    ty = clamp((e.clientY - (r.top + r.height * .5)) / (innerHeight * .5), -1, 1);
  }, { passive: true });

  function wink(i) {
    sfx.wink();
    const el = eyes[i]; el.classList.add('shut'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('shut'), 1000);
    star.classList.add('on'); twk.classList.remove('pop'); void twk.offsetWidth; twk.classList.add('pop');
    star.dataset.eye = i;
    if (!winked) {
      winked = true; root.classList.remove('locked');
      hintText.textContent = 'Scroll'; hint.classList.add('done');
    }
  }
  hits.forEach((h, i) => {
    h.setAttribute('role', 'button'); h.setAttribute('tabindex', '0'); h.setAttribute('aria-label', i ? 'Right eye: click to wink' : 'Left eye: click to wink');
    h.addEventListener('click', () => wink(i));
    h.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); wink(i); } });
  });
  hint.addEventListener('click', () => { if (!winked) wink(0); });
  star.dataset.eye = 0;
  setTimeout(() => hint.classList.add('show'), 1200);

  // a blink every few seconds keeps her alive
  (function blink() {
    setTimeout(() => {
      if (!reduce && !eyes.some(e => e.classList.contains('shut'))) { eyes.forEach(e => e.classList.add('blink')); setTimeout(() => eyes.forEach(e => e.classList.remove('blink')), 130); }
      blink();
    }, 2800 + Math.random() * 3400);
  })();

  let whooshed = false;
  window.Face = {
    // returns where the sparkle starts (px from the stage centre), kept on the winking eye
    frame(p) {
      const fo = 1 - clamp((p - .08) / .22, 0, 1), o = fo * fo * (3 - 2 * fo);
      if (o !== lastO) { wrap.style.opacity = o; wrap.style.pointerEvents = o > .9 ? 'auto' : 'none'; lastO = o; }
      stage.classList.toggle('moving', p > .004);
      hint.style.opacity = p > .004 ? 0 : '';
      muteBtn.style.opacity = p > .02 ? 0 : ''; muteBtn.style.pointerEvents = p > .02 ? 'none' : '';
      if (p > .03 && !whooshed) { whooshed = true; sfx.whoosh(); } else if (p < .01) whooshed = false;
      if (o > 0) {
        cx += (tx - cx) * (reduce ? 1 : .12); cy += (ty - cy) * (reduce ? 1 : .12);
        all.setAttribute('transform', `rotate(${(cx * 5 * A).toFixed(2)} 200 330)`);
        for (const k in L) {
          const f = DEPTH[k];
          let t = `translate(${(cx * 14 * A * f).toFixed(2)} ${(cy * 8 * A * f).toFixed(2)})`;
          if (k === 'feat') t += ` translate(200 225) scale(${(1 - .05 * Math.abs(cx)).toFixed(3)} 1) translate(-200 -225)`;
          L[k].setAttribute('transform', t);
        }
        const px = cx * 9 * A, py = cy * 6 * A;
        pup[0].setAttribute('transform', `translate(${px.toFixed(2)} ${py.toFixed(2)})`);
        pup[1].setAttribute('transform', `translate(${(-px).toFixed(2)} ${py.toFixed(2)})`);      // the right eye is mirrored
        if (p < .1) {
          const r = hits[+star.dataset.eye].getBoundingClientRect();
          ox = r.left + r.width / 2 - innerWidth / 2; oy = r.top + r.height / 2 - innerHeight / 2;
        }
      }
      return { ox, oy };
    }
  };
})();
