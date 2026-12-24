// The first fold's sounds: peeling a sticker (glue crackling as it lets go, following the drag), the moment it comes free and pressing
// it down (a fingertip pat and a smoothing rub), and the wink: as her eye closes, a rising shimmer of little chimes and a breath of air while the gold
// sparkle bursts out. Synthesised with WebAudio, so there is no file to load. Browsers only let a page make sound after the visitor has
// clicked, tapped or pressed a key on it, so the audio is switched on at the first such touch (peeling a sticker counts, and so does the
// Sound switch in the corner); a wink that comes before any of that stays silent.
(() => {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) { window.WinkSfx = { play() {} }; return; }
  let ac = null, out = null, muted = false;
  const api = { last: '' };
  try { muted = localStorage.getItem('wink-sound') === 'off'; } catch (e) {}   // an "off" from an earlier visit is kept
  function ready() {
    if (!ac) {
      ac = new AC();
      out = ac.createGain(); out.gain.value = .55;
      const comp = ac.createDynamicsCompressor(); out.connect(comp); comp.connect(ac.destination);   // keeps the stacked chimes from clipping
      ac.addEventListener('statechange', () => label());                // the Sound switch follows what the browser allows
    }
    if (ac.state === 'suspended') ac.resume();
    return ac.state !== 'closed';
  }
  const wake = e => { if (!(e.target.closest && e.target.closest('#sound-toggle'))) ready(); };   // the switch decides for itself (below)
  ['pointerdown', 'keydown', 'touchend', 'wheel'].forEach(t => addEventListener(t, wake, { capture: true, passive: true }));

  function bell(f, t, dur, gain) {                                  // a small glassy bell: a sine plus a quieter overtone, quick attack, long soft tail
    [[1, 1], [2.76, .28]].forEach(([m, g]) => {
      const o = ac.createOscillator(), v = ac.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(f * m, t);
      v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(gain * g, t + .006); v.gain.exponentialRampToValueAtTime(.0001, t + dur * (m > 1 ? .45 : 1));
      o.connect(v); v.connect(out); o.start(t); o.stop(t + dur + .05);
    });
  }
  function air(t, dur, gain) {                                      // a breath of bright noise under the shimmer, rising
    const len = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain();
    s.buffer = buf; f.type = 'bandpass'; f.Q.value = 2.5;
    f.frequency.setValueAtTime(4000, t); f.frequency.exponentialRampToValueAtTime(10000, t + dur);
    v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(gain, t + dur * .35); v.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(v); v.connect(out); s.start(t); s.stop(t + dur);
  }

  // delay: seconds from now to the moment the eye closes
  // Tries even when the visitor has only scrolled: some browsers allow sound then (a visitor who has clicked on this site before, or a
  // reload after a click). Where the browser still says no, the engine waits, and the wink stays silent rather than chiming late.
  function play(delay = 0) {
    if (muted || !ready()) return;
    if (ac.state === 'running') return notes(delay);
    const t0 = performance.now();
    ac.resume().then(() => { const late = (performance.now() - t0) / 1000; if (ac.state === 'running' && late < delay + .15) notes(Math.max(0, delay - late)); }).catch(() => {});
  }
  function notes(delay) {
    const t = ac.currentTime + delay;
    // the sparkle: a quick rising run of chimes on a bright major chord (E6 G#6 B6 E7 G#7 B7), each a hair out of time like real glitter.
    // (No separate "tink" first: that is the Sound switch's own reply, and the wink shouldn't sound like pressing it again.)
    [1319, 1661, 1976, 2637, 3322, 3951].forEach((f, i) => bell(f, t + i * .055 + Math.random() * .012, .9 - i * .06, .11 - i * .008));
    air(t, .9, .035);
  }

  // ---------- the stickers (peel-place.js) ----------
  // A real sticker peel is not a hiss: it is glue letting go in tiny jumps (stick-slip), a fast train of little clicks whose rate
  // follows how fast the corner is pulled, over a faint dry rasp. So the peel is made while the visitor drags: each pointer move
  // writes the clicks for that slice of time into a small buffer and queues it right after the previous slice.
  function crackle(t, dur, rate, gain, tone = 1) {                     // grains of torn glue: each a tiny burst of dry noise, not a pitch
    const sr = ac.sampleRate, len = Math.max(1, Math.floor(sr * dur)), buf = ac.createBuffer(1, len, sr), d = buf.getChannelData(0);
    let i = Math.floor(-Math.log(1 - Math.random()) / rate * sr);
    while (i < len) {
      const big = Math.random() < .12, a = big ? .8 + Math.random() * .4 : .2 + Math.random() * .4;
      const tau = sr * (big ? .0009 : .00025 + Math.random() * .0005);
      for (let k = 0, n = Math.min(len - i, Math.floor(tau * 4)); k < n; k++) d[i + k] += a * Math.exp(-k / tau) * (Math.random() * 2 - 1);
      i += 1 + Math.floor(-Math.log(1 - Math.random()) / rate * sr);
    }
    const s = ac.createBufferSource(), hp = ac.createBiquadFilter(), lp = ac.createBiquadFilter(), v = ac.createGain();
    s.buffer = buf; hp.type = 'highpass'; hp.frequency.value = 600; lp.type = 'lowpass'; lp.frequency.value = 5500 * tone; v.gain.value = gain;
    s.connect(hp); hp.connect(lp); lp.connect(v); v.connect(out); s.start(t);
  }
  let noise = null;                                                   // one second of white noise, reused for every rasp and rub
  const noiseBuf = () => { if (!noise) { noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return noise; };
  function hush(t, dur, { type = 'bandpass', f0, f1 = f0, q = 1, gain, attack = .004 }) {   // a breath of filtered noise with a soft envelope
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain();
    s.buffer = noiseBuf(); s.loop = true; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(gain, t + attack); v.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(v); v.connect(out); s.start(t, Math.random() * .5); s.stop(t + dur + .02);
  }
  const peeling = { on: false, x: 0, y: 0, at: 0, next: 0, rasp: null };
  function peelStart(x, y) {
    peeling.on = true; peeling.x = x; peeling.y = y; peeling.at = performance.now(); peeling.next = ac.currentTime + .005;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain();   // the dry rasp under the clicks, louder when pulled faster
    s.buffer = noiseBuf(); s.loop = true; f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = .45; v.gain.value = .0001;
    s.connect(f); f.connect(v); v.connect(out); s.start(); peeling.rasp = { s, f, v };
    crackle(peeling.next, .025, 2500, .55);                           // the corner's first little tear
  }
  function peelMove(x, y) {
    const now = performance.now(), dt = Math.min(.06, Math.max(.008, (now - peeling.at) / 1000));
    const speed = Math.hypot(x - peeling.x, y - peeling.y) / dt;      // px per second
    peeling.x = x; peeling.y = y; peeling.at = now;
    const pull = Math.min(1, speed / 900), t = Math.max(ac.currentTime + .005, peeling.next);
    if (pull > .02) crackle(t, dt, 400 + pull * 5200, .3 + pull * .4, .8 + pull * .25);   // tape: the faster the pull, the denser the rip
    peeling.next = t + dt;
    const r = peeling.rasp; r.v.gain.setTargetAtTime(.0001 + pull * .07, ac.currentTime, .015);
  }
  function peelStop() {
    if (!peeling.on) return; peeling.on = false;
    const r = peeling.rasp, t = ac.currentTime; r.v.gain.setTargetAtTime(.0001, t, .02); r.s.stop(t + .15); peeling.rasp = null;
  }
  const SFX = {
    lift() {         // the last strip tears free: a dense, fast rip that cuts off clean
      const t = Math.max(ac.currentTime + .005, peeling.next);
      crackle(t, .05, 7000, .7, 1.05);
      crackle(t + .05, .003, 1e5, .9);
    },
    stick() {        // pressed down: a dry tap of the fingertip, then a quick firm swipe that smooths the tape flat as it grabs
      const t = ac.currentTime + .005;
      crackle(t, .004, 1e5, .7, .7);
      hush(t, .012, { f0: 1800, q: .7, gain: .08, attack: .001 });
      hush(t + .05, .11, { type: 'highpass', f0: 2600, gain: .03, attack: .03 });
      crackle(t + .06, .09, 220, .16, .8);
    },
  };
  const sfx = name => { if (!muted && ac && ready()) { SFX[name](); api.last = name; } };   // api.last: the latest sound, for checking in the console
  // a peel starts once the pointer, pressed on a sticker, has moved a few px (a plain click on a sticker makes no sound), and its
  // crackle follows the pointer until the sticker comes free or is let go
  let press = null;
  addEventListener('pointerdown', e => { const b = e.button === 0 && e.target.closest && e.target.closest('.peel'); press = b ? { x: e.clientX, y: e.clientY, peeled: false } : null; }, true);
  addEventListener('pointermove', e => {
    if (!press) return;
    if (!press.peeled && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 6) {
      press.peeled = true; if (!muted && ac && ready()) { peelStart(e.clientX, e.clientY); api.last = 'peel'; }
    } else if (peeling.on) peelMove(e.clientX, e.clientY);
  }, { passive: true });
  const letGo = () => { press = null; if (ac) peelStop(); };
  addEventListener('pointerup', letGo, true); addEventListener('pointercancel', letGo, true); addEventListener('blur', letGo);
  addEventListener('sticker:lift', () => { press = null; sfx('lift'); if (ac) peelStop(); });
  addEventListener('sticker:drop', () => sfx('stick'));


  // the Sound switch in the first fold. It shows sound as on only when the browser is really letting the page play it and the visitor
  // hasn't turned it off; a click on "Sound off" is itself the permission the browser waits for, and she answers with one small tink.
  // An "off" is remembered between visits.
  const btn = document.getElementById('sound-toggle');
  function label() {
    if (!btn) return;
    const on = !muted && !!ac && ac.state === 'running';
    btn.setAttribute('aria-pressed', on); btn.querySelector('.st-label').textContent = on ? 'Sound on' : 'Sound off';
    btn.setAttribute('aria-label', on ? 'Sound on: click to mute' : 'Sound off: click to turn on');
  }
  if (btn) btn.addEventListener('click', e => {
    e.stopPropagation();
    const on = btn.getAttribute('aria-pressed') === 'true';
    muted = on;
    try { localStorage.setItem('wink-sound', muted ? 'off' : 'on'); } catch (e) {}
    if (!muted && ready()) {
      const t = ac.currentTime + .02, o = ac.createOscillator(), v = ac.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(1760, t); o.frequency.exponentialRampToValueAtTime(2640, t + .07);
      v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(.18, t + .005); v.gain.exponentialRampToValueAtTime(.0001, t + .2);
      o.connect(v); v.connect(out); o.start(t); o.stop(t + .25);
    }
    label();
  });
  label();
  Object.assign(api, { play }); window.WinkSfx = api;
})();
