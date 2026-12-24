// Second fold: each line of the headline gets the Originkit Shiny Pill (bundled in assets/peel-sticker.js), a sheen that sweeps across it.
// The base text is transparent so the h1's gold gradient shows through; the font comes from indie.css.
import { mountShinyPill } from './assets/peel-sticker.js?v=20261225a';
const SHINE = '#ffffff', SPEED = 2.4;                               // sheen colour, and seconds per sweep
const title = document.getElementById('home-title');
document.querySelectorAll('#home-title .home-line').forEach(line => {
  line.setAttribute('aria-hidden', 'true');                         // the h1's aria-label reads the whole sentence once
  mountShinyPill(line, {
    text: line.textContent, textColor: 'transparent', shineColor: SHINE, speed: SPEED,
    font: { fontFamily: 'inherit', fontWeight: 'inherit', fontSize: 'inherit', letterSpacing: 'inherit', lineHeight: 'inherit' },
  });
});
// the lines now paint their own gold (indie.css .shined), once React has drawn them
if (title) requestAnimationFrame(() => requestAnimationFrame(() => title.classList.add('shined')));
