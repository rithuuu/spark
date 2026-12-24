// Case study pages: reading-progress bar and a soft fade-in for each section.
(() => {
  const bar = document.querySelector('.progress');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (bar && !reduce) {
    let ticking = false;
    const update = () => {
      const h = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(scrollY / h, 1) : 0) + ')';
      ticking = false;
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }
  const items = document.querySelectorAll('.reveal');
  if (reduce || !('IntersectionObserver' in window)) { items.forEach(i => i.classList.add('in')); return; }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  items.forEach(i => io.observe(i));
})();

// Contents list: highlight the section being read and grow the gold line beside it.
(() => {
  const toc = document.querySelector('.toc');
  if (!toc) return;
  const links = [...toc.querySelectorAll('a')];
  const secs = links.map(a => document.getElementById(a.hash.slice(1)).closest('.sec'));
  const wrap = document.querySelector('.secs');
  let ticking = false;
  const update = () => {
    ticking = false;
    const mark = innerHeight * .4;
    let cur = 0;
    secs.forEach((s, i) => { if (s.getBoundingClientRect().top <= mark) cur = i; });
    links.forEach((a, i) => { a.classList.toggle('on', i === cur); i === cur ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
    const r = wrap.getBoundingClientRect();
    toc.style.setProperty('--p', Math.min(1, Math.max(0, (mark - r.top) / r.height)).toFixed(4));
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener('resize', update);

  // Phones and tablets (case.css hides the column there): a floating "Contents" button opens this same list as a panel. It appears once
  // the reading starts, and shows which section you are in. Tapping a heading jumps there and closes the panel; so do Esc and a tap outside.
  const fab = document.createElement('button');
  fab.type = 'button'; fab.className = 'toc-fab'; toc.id = toc.id || 'case-contents';
  fab.setAttribute('aria-controls', toc.id); fab.setAttribute('aria-expanded', 'false');
  fab.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h11M4 18h7"/></svg><span>Contents</span><span class="tf-now" aria-hidden="true"></span>';
  document.body.appendChild(fab);
  const now = fab.querySelector('.tf-now'), read = document.querySelector('.read');
  const open = on => {
    toc.classList.toggle('open', on); fab.setAttribute('aria-expanded', on);
    if (on) (toc.querySelector('a.on') || links[0]).focus({ preventScroll: true });
  };
  fab.addEventListener('click', () => open(!toc.classList.contains('open')));
  links.forEach(a => a.addEventListener('click', () => open(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && toc.classList.contains('open')) { open(false); fab.focus(); } });
  addEventListener('pointerdown', e => { if (toc.classList.contains('open') && !toc.contains(e.target) && !fab.contains(e.target)) open(false); }, true);
  const fabState = () => {
    const r = read.getBoundingClientRect(), on = r.top < innerHeight * .6 && r.bottom > innerHeight * .5;   // only while the article is on screen
    fab.classList.toggle('show', on); if (!on && toc.classList.contains('open')) open(false);
    const cur = toc.querySelector('a.on'); now.textContent = cur ? '· ' + cur.textContent.replace(/^\s*\d+\s*/, '') : '';
  };
  addEventListener('scroll', () => requestAnimationFrame(fabState), { passive: true });
  addEventListener('resize', fabState);
  update(); fabState();
})();
