// The sticker quiz. A question sits at the top of the first fold; the answer is one of the six stickers.
// Peel the sticker you think is right completely off, carry it onto her (the dashed ring shows up while you carry) and let go.
// Right: it flies into the tray at the bottom right and the answer is revealed. Wrong: it slides back to where you picked it up.
// Edit QUESTIONS to change the content: `s` is the sticker's name (smiley, microphone, cat, guitar, dog, snorkel), `a` the line shown when it is right.
const hero = document.getElementById('intro');
if (hero) {
  const QUESTIONS = [
    { s: 'snorkel',    q: 'How do I start a new project?',                 a: 'Head first. I dive into the problem before I touch a pixel.' },
    { s: 'cat',        q: 'How do my launches usually land?',              a: 'On their feet. Always.' },
    { s: 'microphone', q: 'What do I design besides screens?',             a: 'Sound. Yes, I design how things sound too.' },
    { s: 'guitar',     q: 'What do I keep tuning until it feels right?',   a: 'The details: every state, every note.' },
    { s: 'dog',        q: 'How should a product treat its users?',         a: 'Loyally. It should look after them.' },
    { s: 'smiley',     q: 'What should a compliance flow feel like?',      a: 'Human. Even a tax form can make you smile.' },
  ];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const order = QUESTIONS.map((q, i) => [Math.random(), q]).sort((a, b) => a[0] - b[0]).map(p => p[1]);
  const el = (tag, cls, parent, text) => { const n = document.createElement(tag); n.className = cls; if (text) n.textContent = text; (parent || hero).appendChild(n); return n; };
  const ui = el('div', 'quiz'), nEl = el('p', 'quiz-n', ui), qEl = el('p', 'quiz-q', ui), fbEl = el('p', 'quiz-fb', ui);
  ui.setAttribute('aria-live', 'polite');
  const zone = el('div', 'quiz-zone'), zl = el('span', 'quiz-zone-l', zone, 'drop your answer on me');
  const tray = el('div', 'quiz-tray'); tray.setAttribute('aria-label', 'Answered stickers');
  let at = 0, busy = false;
  const geo = () => { const r = hero.getBoundingClientRect(); return { cx: r.width * .5, cy: r.height * .44, rx: Math.min(r.width * .22, 250), ry: r.height * .33 }; };
  const layoutZone = () => { const g = geo(); Object.assign(zone.style, { left: g.cx - g.rx + 'px', top: g.cy - g.ry + 'px', width: g.rx * 2 + 'px', height: g.ry * 2 + 'px' }); };
  const inside = (x, y) => { const g = geo(), dx = (x - g.cx) / g.rx, dy = (y - g.cy) / g.ry; return dx * dx + dy * dy < 1; };
  layoutZone(); addEventListener('resize', layoutZone);
  const say = (cls, text) => { fbEl.className = 'quiz-fb ' + cls; fbEl.textContent = text; void fbEl.offsetWidth; fbEl.classList.add('in'); };
  const show = keep => {
    ui.classList.remove('done');
    if (at >= order.length) {
      nEl.textContent = order.length + ' / ' + order.length; qEl.textContent = 'That is the short version of me.'; say('ok', 'Scroll down to see the work.'); ui.classList.add('done'); return;
    }
    nEl.textContent = (at + 1) + ' / ' + order.length; qEl.textContent = order[at].q; if (!keep) say('hint', 'Peel the right sticker off, then drop it on me.');
  };
  addEventListener('sticker:lift', () => { if (!busy) zone.classList.add('on'); });
  addEventListener('sticker:move', e => { zone.classList.toggle('hot', inside(e.detail.x, e.detail.y)); });
  addEventListener('sticker:drop', e => {
    zone.classList.remove('on', 'hot', 'no');
    const { name, box, from, x, y } = e.detail;
    if (busy || at >= order.length || !inside(x, y)) return;
    const cur = order[at];
    if (name !== cur.s) {                                           // wrong: slide back to where it was picked up
      say('no', 'Not that one. Try another sticker.'); zone.classList.add('no'); setTimeout(() => zone.classList.remove('no'), 500);
      box.classList.add('homing'); box.style.left = from.left; box.style.top = from.top; setTimeout(() => box.classList.remove('homing'), 600);
      return;
    }
    busy = true;                                                    // right: fly into the tray, reveal the answer
    const slot = el('span', 'quiz-slot', tray), img = new Image(); img.src = box.querySelector('canvas') ? 'assets/riso/' + ({ smiley: '6_smiley', microphone: '5_mic', cat: '1_cat', guitar: '3_guitar', dog: '2_dog', snorkel: '8_snorkel' })[name] + '.png' : ''; img.alt = name; slot.appendChild(img);
    const b = box.getBoundingClientRect(), t = slot.getBoundingClientRect(), k = t.width / b.width * 1.25;
    const dx = t.left + t.width / 2 - (b.left + b.width / 2), dy = t.top + t.height / 2 - (b.top + b.height / 2);
    box.style.pointerEvents = 'none';
    const fin = () => { box.style.display = 'none'; slot.classList.add('in'); busy = false; at++; try { window.Portrait && window.Portrait.blink && window.Portrait.blink(); } catch (err) {} show(true); };
    say('ok', '\u2713 ' + cur.a);
    if (reduce || !box.animate) fin();
    else box.animate([{ transform: getComputedStyle(box).transform, opacity: 1 }, { transform: `translate(${dx}px, ${dy}px) scale(${k}) rotate(10deg)`, opacity: 1 }], { duration: 650, easing: 'cubic-bezier(.5, -0.2, .3, 1)', fill: 'forwards' }).onfinish = fin;
  });
  show();
}
