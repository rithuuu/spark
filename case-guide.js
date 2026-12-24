// Inside a case study her face travels with you, as it does on the home page. She starts peeking over the At a glance panel; as you
// scroll past the top she lifts off it, flies down in an arc (shrinking a touch mid-flight) and lands in the empty column under the
// Contents list. There she rides down the column as you read, swaying a little and leaning into the scroll, and leaves with the article
// when it ends. On phones and tablets the Contents list is hidden and the text fills the screen, so she docks small at the lower right
// edge instead, peeking in over the text (with a soft shadow so the words behind her stay readable), and rides a little as you read.
// Must load before face-blink.js: the travelling copy is marked data-face, so it shares the panel face's picture and blinks with it.
(() => {
  const hero = document.querySelector('.case-face'), read = document.querySelector('.read'), toc = read && read.querySelector('.toc');
  if (!hero || !read || !toc) return;
  const root = document.documentElement, reduce = matchMedia('(prefers-reduced-motion: reduce)'), wide = matchMedia('(min-width: 56.3125em)');

  const el = document.createElement('div');
  el.className = 'case-guide'; el.dataset.face = hero.dataset.face; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<div class="cg-in"><canvas width="360" height="360"></canvas></div>';
  document.body.appendChild(el);
  const inner = el.firstChild;

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => (1 - Math.cos(Math.PI * t)) / 2;
  const docTop = n => { let y = 0; while (n) { y += n.offsetTop; n = n.offsetParent; } return y; };
  const STICK = 112;                                                   // the Contents list sticks this far down (case.css .toc top)

  let M = null;
  function measure() {
    const vh = innerHeight, vw = root.clientWidth, heroTop = docTop(hero), readTop = docTop(read), readBot = readTop + read.offsetHeight;
    const f0 = Math.max(80, heroTop - vh * .3);                        // she lifts off as the panel nears the top of the screen
    if (!wide.matches) {                                               // phones and tablets: docked at the lower right edge, over the text
      const w = Math.round(clamp(vw * .22, 76, 124)), x = vw - w * .86;  // a sliver of her tucked past the edge, so she covers less text
      const yB = vh - w - 18, yA = Math.max(vh * .45, yB - vh * .22);
      M = { dock: true, vh, w, x, yA, yB, f0, f1: f0 + vh * .5, end: Math.max(f0 + vh * .5 + 1, readBot - vh), readBot, ok: true };
      el.style.width = el.style.height = w + 'px'; el.classList.add('dock');
      return;
    }
    el.classList.remove('dock');
    const tocH = toc.offsetHeight, yA = STICK + tocH + 32;
    const w = Math.round(clamp(vh - yA - 40, 0, 150));                 // she fits under the list, up to 150px; on a short screen she gets smaller
    const col = toc.getBoundingClientRect(), x = col.left + (col.width - w) / 2;
    const rs = getComputedStyle(read), tocDocTop = readTop + parseFloat(rs.paddingTop) + parseFloat(getComputedStyle(toc).marginTop);   // the list is sticky, so its own offsetTop moves with the scroll
    const f1 = Math.max(f0 + vh * .45, tocDocTop - STICK);             // and lands as the Contents list sticks
    M = { vh, w, x, yA, yB: Math.max(yA, vh - w - 28), f0, f1, end: Math.max(f1 + 1, readBot - vh), readBot, ok: w >= 84 };
    el.style.width = el.style.height = w + 'px';
  }

  let lastY = scrollY, tilt = 0, raf = 0, shown = false;
  function lean() { tilt *= .88; inner.style.setProperty('--tilt', tilt.toFixed(2) + 'deg'); raf = Math.abs(tilt) > .05 ? requestAnimationFrame(lean) : 0; }
  function show(on) { if (on !== shown) { shown = on; el.classList.toggle('on', on); hero.classList.toggle('away', on); } }

  function place() {
    if (!M) measure();
    const { vh, w, x, yA, yB, f0, f1, end, readBot, ok, dock } = M, s = scrollY;
    if (!ok || s < f0) { show(false); lastY = s; return; }
    show(true);
    let X, Y, rot = 0, scale = 1, q = 0;
    if (s < f1) {                                                      // flying from the panel to the column
      const t = clamp((s - f0) / (f1 - f0), 0, 1), e = reduce.matches ? Math.round(t) : ease(t), r = hero.getBoundingClientRect();
      const k = r.width / w;                                           // she starts at the panel face's size
      X = lerp(r.left + (r.width - w) / 2, x, e); Y = lerp(r.top + (r.height - w) / 2, yA, e) - Math.sin(Math.PI * t) * vh * .08;
      rot = reduce.matches ? 0 : Math.sin(Math.PI * t) * 12 * (x < r.left ? -1 : 1);   // she turns the way she is flying
      scale = lerp(k, 1, e) * (reduce.matches ? 1 : 1 - Math.sin(Math.PI * t) * .22);
    } else {                                                           // riding the column, from under the list toward the bottom
      q = clamp((s - f1) / (end - f1), 0, 1);
      X = x; Y = lerp(yA, yB, ease(q));
    }
    // at the end of the article the Contents list scrolls away and the column runs out: she stays under the list and shrinks out of sight
    if (s >= f1 && dock) {                                             // docked: as the article ends she shrinks away instead of covering "Next project"
      const room = readBot - s - Y;
      if (room < w) scale = reduce.matches ? (room > w / 2 ? 1 : 0) : clamp(room / w, 0, 1);
    } else if (s >= f1) {
      const top = toc.getBoundingClientRect().bottom + 32, room = readBot - s - 24 - top;
      Y = Math.max(top, Math.min(Y, readBot - s - w - 24));
      if (room < w) scale = reduce.matches ? (room > w / 2 ? 1 : 0) : clamp(room / w, 0, 1);
    }
    el.style.transform = `translate(${X.toFixed(1)}px, ${Y.toFixed(1)}px) rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
    inner.style.setProperty('--sway', reduce.matches ? '0px' : (Math.sin(q * Math.PI * 5) * 7).toFixed(2) + 'px');
    if (!reduce.matches) { tilt = clamp(tilt + (s - lastY) * .06, -9, 9); if (!raf) raf = requestAnimationFrame(lean); }
    lastY = s;
  }

  let queued = false;
  const later = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; place(); }); } };
  const remeasure = () => { measure(); later(); };
  addEventListener('scroll', later, { passive: true });
  addEventListener('resize', remeasure);
  new ResizeObserver(remeasure).observe(document.body);
  document.fonts && document.fonts.ready.then(remeasure);
  measure(); place();
})();
