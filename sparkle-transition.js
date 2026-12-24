// SparkleTransition: one four-point champagne-gold sparkle, drawn as vector SVG in its own fixed, viewport-level overlay.
// It is independent of the character: the character only tells it WHERE (a screen point) and HOW FAR along (progress 0..1).
// Today it plays the small accent at the corner of her winking eye. Later it can grow into a full-screen reveal without
// touching the character: call detach() to freeze its screen position (so head rotation no longer moves it), then drive
// set({ scale }) or play({ to: 'fill' }) to take it past the viewport. Nothing here knows about the portfolio content.
const NS = 'http://www.w3.org/2000/svg';

export class SparkleTransition {
  constructor(opts = {}) {
    this.o = Object.assign({
      x: 0, y: 0,            // screen position (px, viewport coords) of the sparkle's centre
      origin: null,          // expansion origin in screen px {x, y}; defaults to the sparkle's own position
      src: 'assets/sparkle.png',   // the gold four-point sparkle (a cut-out of the reference, transparent background)
      size: 40,              // height of the sparkle at scale 1, in px (the shape is 15 x 21)
      scale: 0, rotation: 0, opacity: 0,
      glow: 1,               // glow intensity: 0 = none, 1 = a delicate halo, higher = brighter
      duration: 1100,        // ms, for play()
      drift: { x: -14, y: -10 },   // the tiny outward movement over the small-sparkle phase, in px
      colors: ['#fff3cf', '#ecd196', '#c9a15a'],   // champagne gold: highlight, body, shadow
    }, opts);
    this.progress = 0; this.detached = false; this._raf = 0;
    const svg = this.svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    Object.assign(svg.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: '40', overflow: 'visible', display: 'none' });
    svg.innerHTML = `<defs>
      <linearGradient id="sparkleGold" gradientUnits="userSpaceOnUse" x1="-5" y1="-8" x2="6" y2="9"><stop offset="0" stop-color="#fff4c8"/><stop offset=".22" stop-color="#ecd080"/><stop offset=".42" stop-color="#bf9440"/><stop offset=".58" stop-color="#f3dc92"/><stop offset=".8" stop-color="#c79c48"/><stop offset="1" stop-color="#9a7230"/></linearGradient>
      <radialGradient id="sparkleShine" cx="-.4" cy="-.5" r="2.4" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fffbe8" stop-opacity=".95"/><stop offset="1" stop-color="#fffbe8" stop-opacity="0"/></radialGradient>
      <linearGradient id="fcTR" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="8" y2="-8"><stop offset="0" stop-color="#fff0a8"/><stop offset="1" stop-color="#e2b13e"/></linearGradient>
      <linearGradient id="fcTL" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="-8" y2="-8"><stop offset="0" stop-color="#f6d672"/><stop offset="1" stop-color="#b98a28"/></linearGradient>
      <linearGradient id="fcBL" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="-8" y2="8"><stop offset="0" stop-color="#e2b13e"/><stop offset="1" stop-color="#85591a"/></linearGradient>
      <linearGradient id="fcBR" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="8" y2="8"><stop offset="0" stop-color="#f8de8a"/><stop offset="1" stop-color="#c0902c"/></linearGradient>
      <linearGradient id="rayV" gradientUnits="userSpaceOnUse" x1="-.55" y1="0" x2=".55" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff9dc" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <linearGradient id="rayH" gradientUnits="userSpaceOnUse" x1="0" y1="-.5" x2="0" y2=".5"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff9dc" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <radialGradient id="coreGlow" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="3.6"><stop offset="0" stop-color="#fffdf0" stop-opacity=".95"/><stop offset=".45" stop-color="#fff0b0" stop-opacity=".45"/><stop offset="1" stop-color="#fff0b0" stop-opacity="0"/></radialGradient>
      <radialGradient id="sparkleFlood" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1"><stop offset="0" stop-color="#f3dc92"/><stop offset=".5" stop-color="#dcb560"/><stop offset="1" stop-color="#b98a30"/></radialGradient>
      <filter id="sparkleGlow" x="-150%" y="-150%" width="400%" height="400%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>
    <rect class="sp-flood" x="0" y="0" width="100%" height="100%" fill="url(#sparkleFlood)" opacity="0"/>
    <g class="sp-pos"><g class="sp-rot"><g class="sp-glow" filter="url(#sparkleGlow)"><image class="sp-shape" href="${this.o.src}" x="-8.73" y="-10.5" width="17.46" height="21" preserveAspectRatio="xMidYMid meet"/><g class="sp-vec" opacity="0"><clipPath id="sparkleClip"><path d="M0 -10.6 Q1.3 -1.5 9.2 0 Q1.3 1.5 0 10.6 Q-1.3 1.5 -9.2 0 Q-1.3 -1.5 0 -10.6Z"/></clipPath><g clip-path="url(#sparkleClip)">
      <rect x="0" y="-11" width="10" height="11" fill="url(#fcTR)"/><rect x="-10" y="-11" width="10" height="11" fill="url(#fcTL)"/><rect x="-10" y="0" width="10" height="11" fill="url(#fcBL)"/><rect x="0" y="0" width="10" height="11" fill="url(#fcBR)"/>
      <rect x="-.55" y="-11" width="1.1" height="22" fill="url(#rayV)"/><rect x="-10" y="-.5" width="20" height="1" fill="url(#rayH)"/>
      <circle r="3.6" fill="url(#coreGlow)"/></g><path d="M0 -10.6 Q1.3 -1.5 9.2 0 Q1.3 1.5 0 10.6 Q-1.3 1.5 -9.2 0 Q-1.3 -1.5 0 -10.6Z" fill="none" stroke="#8a5f16" stroke-width=".16" stroke-linejoin="round"/></g></g><path class="sp-rim" d="M0 -10.5C0 -3.15 2.62 0 8.73 0C2.62 0 0 3.15 0 10.5C0 3.15 -2.62 0 -8.73 0C-2.62 0 0 -3.15 0 -10.5Z" fill="none" stroke="#f1d58a" stroke-width="2.6" stroke-linejoin="round" vector-effect="non-scaling-stroke" opacity="0"/></g></g>`;
    document.body.appendChild(svg);
    this.pos = svg.querySelector('.sp-pos'); this.rot = svg.querySelector('.sp-rot'); this.glowEl = svg.querySelector('.sp-glow'); this.shape = svg.querySelector('.sp-shape'); this.vec = svg.querySelector('.sp-vec'); this.rim = svg.querySelector('.sp-rim'); this.onWindow = null; this.flood = svg.querySelector('.sp-flood'); this.floodG = svg.querySelector('#sparkleFlood');
    this.busy = false;
    this.render();
  }

  // follow the character: while attached, the character re-anchors the sparkle every frame
  anchor(x, y, size) { if (this.detached) return; this.o.x = x; this.o.y = y; if (size) this.o.size = size; }
  // stop following the character: the sparkle now lives purely in viewport space (the starting point for an expansion)
  detach() { this.detached = true; if (!this.o.origin) this.o.origin = { x: this.o.x, y: this.o.y }; return this; }
  attach() { this.detached = false; return this; }
  set(patch) { Object.assign(this.o, patch); this.render(); return this; }

  // the small accent, as a function of progress 0..1: grows from nothing with a soft overshoot, turns gently, drifts outward, fades out
  small(p) {
    const ease = t => 1 - Math.pow(1 - t, 3), inK = Math.min(1, p / .35), outK = Math.max(0, (p - .6) / .4);
    const tw = 1 + .07 * Math.sin(p * 17) * Math.min(1, inK) * (1 - outK);   // a living glint: it breathes while it shines
    const pop = ease(inK) * (1 + .16 * Math.sin(Math.min(1, inK) * Math.PI)) * tw;          // 0 -> 1 with a hair of overshoot
    const k = 1 - outK * outK * (3 - 2 * outK);
    return { scale: pop * (.55 + .45 * k), rotation: -18 + 26 * ease(p) + 3 * Math.sin(p * 9), opacity: Math.min(1, inK * 1.4) * k, dx: this.o.drift.x * ease(p), dy: this.o.drift.y * ease(p) };
  }
  // drive it by progress (0..1): the character's wink timeline calls this every frame
  update(p) {
    this.progress = p;
    const s = this.small(p);
    this.o.scale = s.scale; this.o.rotation = s.rotation; this.o.opacity = s.opacity; this._d = s;
    this.render();
  }
  // a stand-alone timed run (for later phases): animates progress over `duration` ms, then calls done
  play(done) {
    cancelAnimationFrame(this._raf); const t0 = performance.now(), d = this.o.duration;
    const step = now => { const p = Math.min(1, (now - t0) / d); this.update(p); if (p < 1) this._raf = requestAnimationFrame(step); else done && done(); };
    this._raf = requestAnimationFrame(step); return this;
  }
  // the expansion: the sparkle, anchored where it is on screen, grows past the viewport (the tips reach every corner), turning a little, while its light floods
  // the screen and then lifts. Pointer events stay off throughout, so the page underneath is never blocked. Everything is viewport-space, so nothing on the
  // character (head turns, floating) can move it. `progress`-style control: pass {progress} to scrub it yourself instead of playing it.
  explode(opts = {}) {
    const o = this.o, d = this._d || { dx: 0, dy: 0 };
    this.detach(); o.x += d.dx; o.y += d.dy; this._d = { dx: 0, dy: 0 };
    const org = o.origin = opts.origin || { x: o.x, y: o.y };
    const vw = innerWidth, vh = innerHeight, far = Math.max(Math.hypot(org.x, org.y), Math.hypot(vw - org.x, org.y), Math.hypot(org.x, vh - org.y), Math.hypot(vw - org.x, vh - org.y));
    const s0 = Math.max(.05, o.scale), size = o.size, target = far * 1.12 / (this._r45() * size / 21), r0 = o.rotation, dur = opts.duration || 2300;
    this.busy = true; cancelAnimationFrame(this._raf);
    this.floodG.setAttribute('cx', org.x.toFixed(1)); this.floodG.setAttribute('cy', org.y.toFixed(1)); this.floodG.setAttribute('r', (far * 1.15).toFixed(1));
    const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    let peaked = false;
    const frame = e => {
      if (!peaked && e >= .62) { peaked = true; opts.onPeak && opts.onPeak(); }   // the gold now covers the screen: the moment to swap the page underneath
      const u = Math.min(1, e / .62), g = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      this._imgK = 1 - sm(.03, .17, e);                                                 // the gold body of the star dissolves, so the page shows INSIDE the star's outline
      this._rim = sm(.02, .14, e) * (1 - sm(.5, .66, e));                              // a fine gold edge keeps the star's shape readable as it grows   // smootherstep: eases in AND out (zero speed and zero acceleration at both ends), so no jolt as it starts or lands
      o.scale = s0 * Math.pow(target / s0, g); o.rotation = r0 + 12 * (e * e * (3 - 2 * e));
      o.opacity = 1 - sm(.92, 1, e);
      this.render(); this._window();
    };
    const t0 = performance.now();
    const step = now => { const e = opts.progress != null ? opts.progress : Math.min(1, (now - t0) / dur); frame(e); if (e < 1 && opts.progress == null) this._raf = requestAnimationFrame(step); else if (e >= 1) this._finish(opts.done); };
    this._raf = requestAnimationFrame(step); return this;
  }
  // how far from the centre the star's edge is along the diagonal (in the same 21-unit-tall units as its size): the point where it first has to cover a corner
  _r45() { let r = 0; for (let t = 0; t <= 1; t += .005) { const x = 2 * (1 - t) * t * 1.3 + t * t * 9.2, y = -((1 - t) * (1 - t) * 10.6 + 2 * (1 - t) * t * 1.5); if (Math.abs(x + y) < .08) { r = Math.hypot(x, y); break; } } return r || 3.2; }
  _finish(done) { this._imgK = 1; this._rim = 0; if (this.onWindow) this.onWindow(null); this.svg.style.backdropFilter = this.svg.style.webkitBackdropFilter = ''; this.busy = false; this._flood = 0; this.flood.setAttribute('opacity', '0'); this.o.scale = 0; this.o.opacity = 0; this.progress = 0; this.attach(); this.render(); done && done(); }
  // the star's outline in screen px as an even-odd "hole" path (whole viewport minus the star): the page's first fold is clipped by it, so the portfolio shows inside the star
  _window() {
    if (!this.onWindow) return;
    const o = this.o, d = this._d || { dx: 0, dy: 0 }, k = o.size / 21 * o.scale, a = o.rotation * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), X = o.x + d.dx, Y = o.y + d.dy;
    const T = [[0, -10.5], [8.73, 0], [0, 10.5], [-8.73, 0]]; let p = '';
    for (let i = 0; i < 4; i++) { const A = T[i], B = T[(i + 1) % 4];
      for (let n = 0; n < 24; n++) { const t = n / 24, v = 1 - t, b0 = v * v * v, b1 = 3 * v * v * t, b2 = 3 * v * t * t, b3 = t * t * t;
        const px = (b0 * A[0] + b1 * A[0] * .3 + b2 * B[0] * .3 + b3 * B[0]) * k, py = (b0 * A[1] + b1 * A[1] * .3 + b2 * B[1] * .3 + b3 * B[1]) * k;
        p += (p ? 'L' : 'M') + (X + px * c - py * s).toFixed(1) + ' ' + (Y + px * s + py * c).toFixed(1); } }
    const W = innerWidth + 80, H = innerHeight + 80;
    this.onWindow(`M-80 -80H${W}V${H}H-80ZM${p.slice(1)}Z`);
  }
  render() {
    const o = this.o, d = this._d || { dx: 0, dy: 0 }, on = (o.opacity > .002 && o.scale > .002) || (this.busy && (this._flood || 0) > .002);
    this.svg.style.display = on ? '' : 'none'; if (!on) return;
    const k = o.size / 21 * o.scale;
    this.pos.setAttribute('transform', `translate(${(o.x + d.dx).toFixed(2)} ${(o.y + d.dy).toFixed(2)})`);
    this.rot.setAttribute('transform', `rotate(${o.rotation.toFixed(2)}) scale(${k.toFixed(4)})`);
    const px = o.size * o.scale;
    // the glossy gold sparkle picture is the star. Only once it has grown past what a picture can hold sharp does the same-shaped vector star fade in over it
    const t = Math.min(1, Math.max(0, (px - 420) / 700)), big = t * t * (3 - 2 * t);
    const ik = this._imgK == null ? 1 : this._imgK;
    this.shape.setAttribute('opacity', big >= .999 ? '0' : ik.toFixed(3)); this.vec.setAttribute('opacity', (big * ik).toFixed(3));
    this.rim.setAttribute('opacity', (this._rim || 0).toFixed(3));
    this.glowEl.style.opacity = String(Math.min(1, o.opacity));
    this.glowEl.setAttribute('filter', o.glow > 0 && px < 260 ? 'url(#sparkleGlow)' : 'none');
    this.svg.style.opacity = String(Math.min(1, o.opacity));
    this.svg.style.filter = o.glow > 1 ? `drop-shadow(0 0 ${(o.glow * 4).toFixed(1)}px rgba(236,209,150,.6))` : '';
  }
  destroy() { cancelAnimationFrame(this._raf); this.svg.remove(); }
}
