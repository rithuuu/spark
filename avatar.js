// Hero avatar: the exact illustration (assets/avatar.webp), rigged.
//   - the cut-out portrait tilts toward the pointer (CSS 3D transform on one element)
//   - the two black irises are separate layers that glance toward the pointer (SVG overlays clipped to the eye shapes)
//   - she blinks now and then; click / tap / Enter on an eye and she winks
// Customise her movement below. Live: Avatar.MOTION.tilt.y = 14 in the console, then Avatar.refresh().
const MOTION = {
  follow: { ease: .12, reach: 1 },         // ease: share of the gap closed per frame (lower = lazier). reach: 1 = full lean when the pointer is half a screen away
  tilt:   { x: 5, y: 7 },                  // degrees the card rotates at full lean (x = nod up/down, y = turn left/right)
  lift:   { x: 8, y: 5 },                  // px the card slides toward the pointer
  pupil:  { x: 14, y: 11, down: .65 },     // px the irises travel, in illustration pixels (1024 wide). down: looking down travels this share of y, so the iris never leaves the upper lid
  blink:  { min: 2800, max: 6200, ms: 130 },
  wink:   { hold: 1000, sparkle: false },  // ms the eye stays shut after a click; sparkle = a small gold star on the winking eye
  float:  { y: 0, seconds: 6 }             // an idle bob in px (0 = off; try 6) for the 'hovering in space' feel
};

(() => {
  const $ = id => document.getElementById(id);
  const svg = $('avatar'), card = $('avatarWrap');
  if (!svg || !card) return;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const pupils = [$('pupilL'), $('pupilR')], eyes = [$('eyeL'), $('eyeR')], hits = [$('hitL'), $('hitR')];
  let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, visible = true;

  function render() {
    raf = 0;
    const M = MOTION, A = reduce.matches ? .5 : 1, e = reduce.matches ? 1 : M.follow.ease;
    cx += (tx - cx) * e; cy += (ty - cy) * e;
    card.style.transform = `rotateY(${(cx * M.tilt.y * A).toFixed(2)}deg) rotateX(${(-cy * M.tilt.x * A).toFixed(2)}deg) translate(${(cx * M.lift.x * A).toFixed(1)}px, ${(cy * M.lift.y * A).toFixed(1)}px)`;
    const px = cx * M.pupil.x * A, py = cy * M.pupil.y * A * (cy > 0 ? M.pupil.down : 1);
    pupils.forEach(p => p.setAttribute('transform', `translate(${px.toFixed(1)} ${py.toFixed(1)})`));
    if (Math.abs(tx - cx) + Math.abs(ty - cy) > .002 && visible) raf = requestAnimationFrame(render);   // sleeps once she has caught up
  }
  const wake = () => { if (!raf && visible) raf = requestAnimationFrame(render); };

  addEventListener('pointermove', e => {
    const r = card.getBoundingClientRect(), k = MOTION.follow.reach;
    tx = clamp((e.clientX - (r.left + r.width / 2)) / (innerWidth * .5 / k), -1, 1);
    ty = clamp((e.clientY - (r.top + r.height / 2)) / (innerHeight * .5 / k), -1, 1);
    wake();
  }, { passive: true });
  document.addEventListener('pointerleave', () => { tx = 0; ty = 0; wake(); });
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) wake(); }, { threshold: 0 }).observe(card);

  // wink: the eye stays shut for MOTION.wink.hold ms
  function wink(i) {
    const el = eyes[i]; el.classList.add('shut'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('shut'), MOTION.wink.hold);
    if (MOTION.wink.sparkle && !reduce.matches) sparkle(i);
  }
  const NS = 'http://www.w3.org/2000/svg';
  function sparkle(i) {
    const g = document.createElementNS(NS, 'path');
    g.setAttribute('d', 'M0 -46 Q4 -9 30 0 Q4 9 0 46 Q-4 9 -30 0 Q-4 -9 0 -46Z');
    g.setAttribute('fill', '#F7DC5B'); g.setAttribute('stroke', '#14110F'); g.setAttribute('stroke-width', '5'); g.setAttribute('stroke-linejoin', 'round');
    const w = document.createElementNS(NS, 'g'); w.setAttribute('transform', `translate(${i ? 668 : 350} 520)`); w.appendChild(g); svg.appendChild(w);
    g.animate([{ transform: 'scale(.3) rotate(-20deg)', opacity: 0 }, { transform: 'scale(1.1) rotate(0)', opacity: 1, offset: .35 }, { transform: 'scale(1) translateY(-24px)', opacity: 0 }],
      { duration: 700, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'both' }).onfinish = () => w.remove();
    g.style.transformBox = 'fill-box'; g.style.transformOrigin = 'center';
  }
  hits.forEach((h, i) => {
    h.setAttribute('role', 'button'); h.setAttribute('tabindex', '0');
    h.setAttribute('aria-label', i ? 'Right eye: click to wink' : 'Left eye: click to wink');
    h.addEventListener('click', () => wink(i));
    h.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); wink(i); } });
  });

  // a blink every few seconds (off with reduced motion, and while the tab or the hero is hidden)
  (function blink() {
    setTimeout(() => {
      if (!reduce.matches && visible && !document.hidden && !eyes.some(e => e.classList.contains('shut'))) {
        eyes.forEach(e => e.classList.add('blink')); setTimeout(() => eyes.forEach(e => e.classList.remove('blink')), MOTION.blink.ms);
      }
      blink();
    }, MOTION.blink.min + Math.random() * (MOTION.blink.max - MOTION.blink.min));
  })();

  const applyFloat = () => { svg.classList.toggle('float', MOTION.float.y > 0); svg.style.setProperty('--fy', -MOTION.float.y + 'px'); svg.style.setProperty('--fs', MOTION.float.seconds + 's'); };
  applyFloat();

  // handle for tinkering
  window.Avatar = { MOTION, wink, refresh() { applyFloat(); wake(); } };
})();
