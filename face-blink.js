// Her faces around the site blink the same way as the hero portrait (portrait3d.js): every 2.6 to 6.2 s, sometimes twice in a row; the
// lids fall fast and accelerate, hold a moment, and rise slower, easing out. Each picture is drawn once on a hidden 1024 px canvas, a lid is
// painted over each traced eye opening, and the result is copied onto every canvas that shows that face. A face's clock only runs while
// one of its canvases is on screen.
//   FaceBlink.mount({ src, eyes, skinY }, [canvas, ...])  ->  { draw(b), add(canvas) }
//   eyes: per eye opening, its top and bottom edges as x -> y (picture px, x rising), from one corner to the other
//   skinY: where to sample the skin under the eyes (picture px), for the lid's colour at the lash line
(() => {
  const BLINK = { min: 2600, max: 6200, close: 55, hold: 20, open: 80, double: 0.18 };   // ms, the hero portrait's values
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const rnd = (a, b) => a + Math.random() * (b - a);
  const at = (pts, x) => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0 || 1); } return pts[pts.length - 1][1]; };

  function paintLids(g, EYES, skins, b) {                           // b: 0 open .. 1 shut
    EYES.forEach((e, i) => {
      const x0 = e.top[0][0], x1 = e.top[e.top.length - 1][0], n = 48, edge = [];
      for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, t = at(e.top, x), u = at(e.bot, x); edge.push([x, t + (u - t) * b + Math.sin(Math.PI * k / n) * 4 * b]); }   // the lid edge sags a little in the middle as it closes
      g.save();
      // clip to the eye opening, grown a touch so the white's soft rim is covered too
      g.beginPath(); e.top.forEach(([x, y], k) => k ? g.lineTo(x, y - 3) : g.moveTo(x - 2, y)); [...e.bot].reverse().forEach(([x, y]) => g.lineTo(x, y + 3)); g.closePath(); g.clip();
      const yTop = Math.min(...e.top.map(p => p[1])) - 4, yBot = Math.max(...e.bot.map(p => p[1])) + 4;
      // the hero portrait's lid colours: a deeper rose crease at the top, rose pink, then gold shimmer toward the lash line, the skin taking over at the very bottom
      const grad = g.createLinearGradient(0, yTop, 0, yBot);
      grad.addColorStop(0, 'rgb(186,104,96)'); grad.addColorStop(.2, 'rgb(226,156,146)'); grad.addColorStop(.6, 'rgb(222,178,140)'); grad.addColorStop(.9, 'rgb(219,176,140)'); grad.addColorStop(1, skins[i]);
      g.beginPath(); g.moveTo(x0 - 4, yTop); g.lineTo(x1 + 4, yTop); for (let k = edge.length - 1; k >= 0; k--) g.lineTo(edge[k][0], edge[k][1]); g.closePath();
      g.fillStyle = grad; g.fill();
      // the lid is round: a soft light across its middle, and a little shade where it tucks under the brow bone
      const cx = (x0 + x1) / 2, cy = (yTop + yBot) / 2 + 6, rad = (x1 - x0) * .5;
      const hl = g.createRadialGradient(cx, cy, 0, cx, cy, rad); hl.addColorStop(0, 'rgba(255,240,225,.32)'); hl.addColorStop(1, 'rgba(255,240,225,0)');
      g.fillStyle = hl; g.fill();
      const sh = g.createLinearGradient(0, yTop, 0, yTop + 26); sh.addColorStop(0, 'rgba(60,25,20,.35)'); sh.addColorStop(1, 'rgba(60,25,20,0)');
      g.fillStyle = sh; g.fill();
      g.restore();
      // the lash line rides on the lid edge, thicker as the eye shuts
      g.beginPath(); edge.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y));
      g.lineWidth = 2 + 5 * b; g.lineCap = 'round'; g.strokeStyle = 'rgba(14,9,8,' + Math.min(1, b * 1.6) + ')'; g.stroke();
      if (b > .6) {                                                  // nearly shut: a few lashes at the outer end, as on a closed eye
        const outerLeft = (x0 + x1) / 2 < 512, a = (b - .6) / .4;
        for (let l = 0; l < 4; l++) {
          const k = outerLeft ? 4 + l * 4 : edge.length - 5 - l * 4, [x, y] = edge[k], dir = outerLeft ? -1 : 1;
          g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + dir * (6 + l), y + 8, x + dir * (12 + l * 2), y + 11 + l);
          g.lineWidth = 2.2; g.strokeStyle = 'rgba(14,9,8,' + a + ')'; g.stroke();
        }
      }
    });
  }

  function mount({ src, eyes, skinY }, canvases = []) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 1024;
    const g = cv.getContext('2d', { willReadFrequently: true }), img = new Image(), list = [], shown = new Set();
    let skins = null, bl = null, next = 0, timer = 0, running = false;
    const io = new IntersectionObserver(es => { for (const en of es) { if (en.isIntersecting) { shown.add(en.target); copy(en.target); } else shown.delete(en.target); } });
    function copy(c) { if (!skins) return; const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.drawImage(cv, 0, 0, c.width, c.height); }
    function draw(b = 0, all = true) {
      if (!skins) return;
      g.clearRect(0, 0, 1024, 1024); g.drawImage(img, 0, 0, 1024, 1024);
      if (b > .002) paintLids(g, eyes, skins, b);
      for (const c of list) if (all || shown.has(c)) copy(c);
    }
    function frame(now) {
      if (!bl && now >= next) { const k = .85 + Math.random() * .35; bl = { t0: now, cl: BLINK.close * k, ho: BLINK.hold * k, op: BLINK.open * k }; }   // no two blinks alike
      let b = 0;
      if (bl) { const p = now - bl.t0, { cl, ho, op } = bl;
        if (p >= cl + ho + op) { bl = null; next = now + (Math.random() < BLINK.double ? 110 + Math.random() * 70 : rnd(BLINK.min, BLINK.max)); }
        else b = p < cl ? (p / cl) ** 2 : p < cl + ho ? 1 : Math.pow(1 - (p - cl - ho) / op, 2.2); }   // falls fast and accelerates; rises slower, easing out
      draw(b, false);
      if (bl) requestAnimationFrame(frame); else { running = false; tick(); }
    }
    function tick() {                                                // sleep until the next blink is due, and only blink while she is on screen
      clearTimeout(timer);
      if (reduce.matches) return;
      timer = setTimeout(() => { if (running) return; if (shown.size) { running = true; requestAnimationFrame(frame); } else { next = Math.max(next, performance.now() + 600); tick(); } },
        Math.max(16, next - performance.now()));
    }
    const add = c => { list.push(c); io.observe(c); copy(c); };
    img.onload = () => {
      g.drawImage(img, 0, 0, 1024, 1024);
      skins = eyes.map(e => { let r = 0, gg = 0, b = 0; const x0 = e.top[0][0], x1 = e.top[e.top.length - 1][0];
        for (let k = 0; k < 4; k++) { const d = g.getImageData(x0 + (x1 - x0) * (k + .5) / 4 | 0, skinY, 1, 1).data; r += d[0]; gg += d[1]; b += d[2]; }
        return `rgb(${r / 4 | 0},${gg / 4 | 0},${b / 4 | 0})`; });
      draw(0);
      next = performance.now() + rnd(900, 2400); tick();
    };
    img.src = src;
    canvases.forEach(add);
    return { draw, add };
  }

  // the faces themselves: where each picture is and where its eyes are (traced by hand on the 1024 px picture)
  const FACES = {
    coffee: { src: 'assets/expressions/fold3-coffee.webp', skinY: 636, eyes: [
      { top: [[283, 500], [307, 492], [340, 487], [373, 488], [400, 495], [420, 507], [440, 530], [453, 560], [463, 587], [467, 610]],
        bot: [[283, 500], [290, 553], [307, 583], [327, 597], [357, 607], [390, 612], [427, 613], [467, 610]] },
      { top: [[577, 612], [580, 577], [593, 540], [613, 513], [640, 498], [673, 490], [707, 488], [740, 492], [773, 503], [777, 510]],
        bot: [[577, 612], [623, 613], [673, 607], [713, 597], [740, 583], [763, 560], [773, 533], [777, 510]] } ] },
    laptop: { src: 'assets/expressions/work-laptop.webp', skinY: 625, eyes: [   // her glasses: the frame sits outside the openings, so the lids stay behind the lenses
      { top: [[298, 505], [300, 470], [315, 462], [340, 459], [380, 461], [410, 470], [432, 487], [448, 510], [457, 530], [461, 548]],
        bot: [[298, 505], [302, 540], [318, 560], [345, 570], [380, 573], [415, 571], [440, 563], [455, 555], [461, 548]] },
      { top: [[562, 545], [570, 515], [585, 485], [605, 467], [630, 460], [680, 459], [720, 462], [737, 472], [740, 500]],
        bot: [[562, 545], [575, 560], [605, 570], [655, 573], [695, 566], [725, 551], [737, 532], [740, 500]] } ] },
    star: { src: 'assets/expressions/work-star.webp', skinY: 596, eyes: [        // she is winking: only the open eye blinks
      { top: [[300, 500], [301, 482], [320, 472], [360, 470], [390, 472], [420, 482], [440, 505], [455, 535], [466, 567]],
        bot: [[300, 500], [303, 525], [315, 545], [340, 560], [380, 570], [420, 571], [466, 567]] } ] },
    pen: { src: 'assets/expressions/work-pen.webp', skinY: 597, eyes: [
      { top: [[296, 500], [297, 467], [315, 455], [350, 450], [390, 452], [420, 462], [445, 485], [460, 515], [470, 550], [472, 567]],
        bot: [[296, 500], [297, 530], [310, 545], [340, 560], [380, 569], [430, 570], [472, 567]] },
      { top: [[577, 560], [580, 530], [595, 495], [620, 470], [655, 455], [705, 452], [745, 455], [769, 465], [771, 490]],
        bot: [[577, 560], [590, 570], [630, 572], [680, 567], [720, 557], [750, 545], [767, 530], [771, 490]] } ] },
    headphones: { src: 'assets/expressions/work-headphones.webp', skinY: 632, eyes: [   // headphones on, ready to listen
      { top: [[272, 502], [285, 488], [310, 481], [350, 480], [385, 485], [410, 500], [425, 520], [440, 545], [452, 575], [458, 598]],
        bot: [[272, 502], [280, 540], [295, 572], [320, 592], [360, 605], [410, 607], [458, 598]] },
      { top: [[567, 600], [575, 575], [588, 545], [605, 515], [630, 493], [665, 483], [705, 481], [740, 484], [760, 490], [768, 500]],
        bot: [[567, 600], [610, 607], [660, 607], [705, 598], [738, 578], [758, 548], [766, 520], [768, 500]] } ] },
    coolers: { src: 'assets/expressions/work-coolers.webp', skinY: 640, eyes: [] },     // tinted sunglasses: her eyes stay behind the lenses, so no lids are painted
    mic: { src: 'assets/expressions/about-mic.webp', skinY: 630, eyes: [            // About me: singing into a vintage mic
      { top: [[280, 483], [300, 470], [340, 465], [380, 465], [410, 472], [430, 485], [445, 505], [455, 535], [462, 565], [466, 592]],
        bot: [[280, 483], [285, 520], [295, 555], [320, 580], [360, 592], [410, 597], [466, 592]] },
      { top: [[577, 593], [580, 560], [592, 530], [610, 505], [635, 483], [670, 472], [710, 470], [750, 472], [775, 478], [780, 487]],
        bot: [[577, 593], [620, 596], [670, 592], [710, 582], [745, 568], [770, 545], [778, 515], [780, 487]] } ] },
    book: { src: 'assets/expressions/exp-book.webp', skinY: 580, eyes: [          // Experience: hugging a notebook
      { top: [[305, 447], [320, 440], [350, 438], [380, 440], [410, 445], [430, 458], [445, 480], [455, 505], [462, 525], [465, 543]],
        bot: [[305, 447], [310, 480], [320, 510], [340, 530], [370, 540], [410, 545], [465, 543]] },
      { top: [[560, 543], [565, 510], [578, 480], [595, 460], [620, 445], [650, 440], [690, 440], [720, 445], [733, 455]],
        bot: [[560, 543], [600, 548], [640, 545], [680, 537], [710, 522], [725, 500], [733, 455]] } ] },
    giggle: { src: 'assets/expressions/learn-giggle.webp', skinY: 600, eyes: [   // Learnings: giggling behind her hands, eyes glancing down
      { top: [[282, 512], [295, 495], [330, 482], [370, 479], [410, 482], [435, 495], [450, 520], [457, 545], [459, 575]],
        bot: [[282, 512], [295, 540], [330, 551], [380, 560], [420, 567], [459, 575]] },
      { top: [[580, 579], [582, 545], [595, 515], [615, 495], [645, 482], [680, 479], [720, 482], [750, 495], [762, 512]],
        bot: [[580, 579], [610, 572], [655, 565], [705, 556], [740, 545], [760, 527], [762, 512]] } ] },
    thumbs: { src: 'assets/expressions/contact-thumbs.webp', skinY: 615, eyes: [   // Contact: a thumbs up
      { top: [[300, 480], [320, 470], [350, 466], [380, 467], [410, 475], [430, 490], [445, 515], [455, 545], [463, 575]],
        bot: [[300, 480], [305, 515], [315, 545], [335, 565], [370, 578], [410, 582], [463, 575]] },
      { top: [[561, 575], [565, 545], [578, 515], [595, 495], [620, 478], [650, 470], [690, 468], [725, 475], [738, 483]],
        bot: [[561, 575], [600, 582], [640, 580], [680, 572], [710, 560], [728, 540], [735, 515], [738, 483]] } ] },
  };
  // pages below the site root (the case studies) reach the pictures one folder up
  const base = document.currentScript && document.currentScript.src ? new URL('.', document.currentScript.src).href : '';
  const face = (name, canvases) => { const f = FACES[name]; return mount({ ...f, src: base + f.src }, canvases); };

  window.FaceBlink = { mount, face, paintLids, FACES };
  // any element marked data-face="laptop|star|pen|headphones|coolers|coffee" gets that face drawn on its canvas
  const byName = {};
  document.querySelectorAll('[data-face]').forEach(el => { const c = el.querySelector('canvas'); if (c && FACES[el.dataset.face]) (byName[el.dataset.face] = byName[el.dataset.face] || []).push(c); });
  for (const n in byName) face(n, byName[n]);
})();
