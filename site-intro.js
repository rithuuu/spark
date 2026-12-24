// The intro and the portfolio. The first screen is the portrait; she winks (5 s after load, or sooner if the visitor scrolls / presses a key / clicks "Scroll to enter"),
// the gold sparkle grows over the screen, and at its peak the page underneath is swapped for the portfolio: the nav and the headline, then the rest of the page.
// The intro always lands on the second fold; only "All work" from a case study skips it. Visitors who prefer reduced motion get no wink or sparkle: "Scroll to enter" simply opens the portfolio.
const root = document.documentElement, intro = document.getElementById('intro'), nav = document.querySelector('.site-nav');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let revealed = false;
// the sparkle starts to grow: the portfolio is put in place (at its top) UNDER the first fold, and the first fold gets a star-shaped hole that follows the sparkle
function opening() {
  if (revealed || root.classList.contains('opening')) return;
  scrollTo({ top: 0, behavior: 'instant' });
  root.classList.remove('intro-on'); root.classList.add('opening');
  const sp = window.Portrait && window.Portrait.sparkle;
  if (sp) sp.onWindow = d => { intro.style.clipPath = d ? `path(evenodd, "${d}")` : ''; };
}
// the star's window now covers the screen: drop the first fold for good
function reveal() {
  if (revealed) return; revealed = true;
  root.classList.remove('intro-on', 'opening');
  if (intro) { intro.classList.add('gone'); intro.style.clipPath = ''; }
  // the intro always opens onto the second fold, whatever is in the address: a leftover #work (from the nav or a case study's "All work") is dropped,
  // so neither this visit nor a reload jumps past the fold (only "All work" from a case study skips the intro and goes there: see index.html)
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  scrollTo({ top: 0, behavior: 'instant' }); settle();
}
// after the sparkle the page lands on the second fold and stays there: the scroll that opened the intro (and its trackpad momentum) is
// swallowed until the wheel has been still for a moment, so the next scroll is a fresh, deliberate one
function settle() {
  const t0 = performance.now(); let last = t0;
  const swallow = e => { const now = performance.now(); if (now - t0 < 900 || now - last < 260) { last = now; e.preventDefault(); scrollTo({ top: 0, behavior: 'instant' }); } else stop(); };
  const keys = e => { if (performance.now() - t0 < 900 && ['ArrowDown', 'PageDown', ' ', 'End'].includes(e.key)) e.preventDefault(); };
  const hold = () => { if (performance.now() - t0 < 1100 && scrollY > 0) scrollTo({ top: 0, behavior: 'instant' }); };   // a swipe's momentum on a phone scrolls without wheel events
  const stop = () => { removeEventListener('wheel', swallow); removeEventListener('touchmove', swallow); removeEventListener('keydown', keys); removeEventListener('scroll', hold); };
  addEventListener('scroll', hold, { passive: true });
  addEventListener('wheel', swallow, { passive: false });
  addEventListener('touchmove', swallow, { passive: false });
  addEventListener('keydown', keys);
  setTimeout(stop, 2600);                                                   // never hold the page longer than this
}
if (root.classList.contains('intro-on')) {
  addEventListener('intro:start', opening);
  addEventListener('intro:peak', reveal);                                   // fired by the sparkle when its gold covers the screen
  let started = false;
  // the tapes come first: until both are ripped off, a scroll only makes them twitch; after that it opens the page
  const tapesLeft = !!document.querySelector('.mystery');
  let armed = !tapesLeft;
  addEventListener('tape:cleared', () => { armed = true; });
  const go = () => {
    if (started || revealed) return;
    if (!armed) { dispatchEvent(new Event('tape:nudge')); return; }
    started = true;
    if (reduce.matches) return reveal();
    const wink = () => window.Portrait && window.Portrait.wink && window.Portrait.wink();
    if (window.Portrait && window.Portrait.wink) wink(); else addEventListener('load', wink);
    setTimeout(reveal, 9000);                                               // only if the wink could never play (no WebGL, a script error): open the page rather than trap anyone
  };
  const enter = document.querySelector('.intro-enter');
  if (enter) enter.addEventListener('click', go);                          // the keyboard way in: shown only when Tab lands on it
  addEventListener('wheel', e => { if (e.deltaY > 4) go(); }, { passive: true });
  // a swipe opens the portfolio only when it starts on empty space (not on a sticker, the Sound switch or a button), is one finger, and goes
  // clearly upward: dragging a sticker up or down, or a sideways flick, never counts as a scroll
  let sw = null;
  addEventListener('touchstart', e => {
    const t = e.target, own = t.closest && t.closest('.peel, button, a, [role=button]');
    sw = e.touches.length === 1 && !own ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }, { passive: true });
  addEventListener('touchmove', e => {
    if (root.classList.contains('intro-on') && e.cancelable) e.preventDefault();   // the fold holds still under the finger: no bounce, no wobble
    if (!sw || e.touches.length !== 1 || document.querySelector('.peel.lifted')) return;
    const dx = e.touches[0].clientX - sw.x, dy = sw.y - e.touches[0].clientY;
    if (dy > 36 && dy > Math.abs(dx) * 1.4) { sw = null; go(); }
  }, { passive: false });
  addEventListener('touchend', () => { sw = null; }, { passive: true });
  addEventListener('keydown', e => { if (['ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key) && !(e.target.closest && e.target.closest('a,button,[role=button]'))) go(); });
}
// the nav gets a soft backing once the page has moved
const onScroll = () => nav && nav.classList.toggle('past', scrollY > 24);
addEventListener('scroll', onScroll, { passive: true }); onScroll();
