// Experience roadmap: draws a winding road through every stop's pin, fills it in gold up to the point you have
// scrolled to, moves a glowing traveller along it, lights each stop as it is reached and ticks the big year behind
// the road from 2017 up to now. With reduced motion the whole road is drawn and every stop is lit.
(() => {
  const map = document.querySelector('.roadmap');
  if (!map) return;
  const svg = map.querySelector('.road');
  const stops = [...map.querySelectorAll('.stop')];
  const odo = map.querySelector('.odo span');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const NS = 'http://www.w3.org/2000/svg';
  const el = (name, attrs) => { const e = document.createElementNS(NS, name); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };

  svg.innerHTML = `
    <defs>
      <linearGradient id="roadGold" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#a8761a"/><stop offset=".45" stop-color="#e6c15a"/><stop offset="1" stop-color="#fff3bd"/>
      </linearGradient>
      <radialGradient id="roadGlow"><stop offset="0" stop-color="#fff3bd" stop-opacity=".9"/><stop offset=".35" stop-color="#e6c15a" stop-opacity=".35"/><stop offset="1" stop-color="#e6c15a" stop-opacity="0"/></radialGradient>
    </defs>`;
  const bed = el('path', { fill: 'none', stroke: '#111', 'stroke-width': 22, 'stroke-linecap': 'round' });
  const lane = el('path', { fill: 'none', stroke: '#2e2e2e', 'stroke-width': 1.5, 'stroke-dasharray': '2 11', 'stroke-linecap': 'round' });
  const gold = el('path', { fill: 'none', stroke: 'url(#roadGold)', 'stroke-width': 2.5, 'stroke-linecap': 'round' });
  const trav = el('g', { class: 'traveller' });
  trav.append(el('circle', { r: 26, fill: 'url(#roadGlow)' }), el('path', { d: 'M0-9C1 -2 2-1 9 0C2 1 1 2 0 9C-1 2-2 1-9 0C-2-1-1-2 0-9Z', fill: '#fff3bd' }));
  svg.append(bed, lane, gold, trav);

  let len = 0, samples = [], pins = [];

  function build() {
    const box = map.getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    map.querySelector('#roadGold').setAttribute('y2', box.height);
    pins = stops.map(s => {
      const r = s.querySelector('.pin').getBoundingClientRect();
      return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top, year: +s.dataset.year, stop: s };
    });
    // vertical S-curves between consecutive pins, starting from the top edge above the first one
    let d = `M${pins[0].x} 0 L${pins[0].x} ${pins[0].y}`;
    for (let i = 1; i < pins.length; i++) {
      const a = pins[i - 1], b = pins[i], h = (b.y - a.y) * .55;
      d += ` C${a.x} ${a.y + h} ${b.x} ${b.y - h} ${b.x} ${b.y}`;
    }
    [bed, lane, gold].forEach(p => p.setAttribute('d', d));
    len = gold.getTotalLength();
    gold.style.strokeDasharray = `${len} ${len}`;
    samples = [];
    for (let l = 0; l <= len; l += 6) samples.push({ l, y: gold.getPointAtLength(l).y });
    samples.push({ l: len, y: gold.getPointAtLength(len).y });
    update();
  }

  function lengthAtY(y) {
    if (y <= 0) return 0;
    let lo = 0, hi = samples.length - 1;
    if (y >= samples[hi].y) return len;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (samples[m].y < y) lo = m; else hi = m; }
    const a = samples[lo], b = samples[hi];
    return a.l + (b.l - a.l) * ((y - a.y) / ((b.y - a.y) || 1));
  }

  function update() {
    if (!len) return;
    const box = map.getBoundingClientRect();
    const reduce = still.matches;
    map.classList.toggle('live', !reduce);
    const at = reduce ? Infinity : innerHeight * .62 - box.top;   // the traveller rides a little below the middle of the screen
    const l = lengthAtY(at);
    gold.style.strokeDashoffset = len - l;
    const p = gold.getPointAtLength(l);
    trav.setAttribute('transform', `translate(${p.x} ${p.y})`);
    trav.style.opacity = reduce || l <= 0 || l >= len ? 0 : 1;
    pins.forEach(pin => pin.stop.classList.toggle('reached', pin.y <= p.y + 1));
    // the year behind the road: interpolated between the stops either side of the traveller
    let year = pins[0].year;
    for (let i = 0; i < pins.length; i++) {
      const a = pins[i], b = pins[i + 1];
      if (p.y >= a.y) year = b && p.y < b.y ? a.year + (b.year - a.year) * (p.y - a.y) / (b.y - a.y) : a.year;
    }
    odo.textContent = Math.floor(year);
  }

  let queued = false;
  const tick = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; update(); }); } };
  addEventListener('scroll', tick, { passive: true });
  new ResizeObserver(build).observe(map);
  still.addEventListener('change', update);
  document.fonts?.ready.then(build);
  build();
})();
