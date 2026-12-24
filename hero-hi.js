// Types the hero lines (data-texts in index.html) behind the portrait with the Originkit Type Sequence (bundled in assets/peel-sticker.js).
// The text and font come from index.html and indie.css; the cursor is sized from the font size so it scales with the headline.
import { mountTypeSequence } from './assets/peel-sticker.js?v=20261225a';
const box = document.getElementById('heroHi');
if (box) {
  const texts = box.dataset.texts.split('|').map(t => t.replace(/\\n/g, '\n'));
  const props = () => {
    const fs = parseFloat(getComputedStyle(box).fontSize);
    return {
      texts,
      font: { fontFamily: 'inherit', fontWeight: 'inherit', fontSize: 'inherit', letterSpacing: 'inherit', lineHeight: 'inherit', textAlign: 'center' },
      color: 'var(--text)',
      cursorColor: 'var(--gold)', cursorBorderColor: 'transparent',
      cursorWidth: Math.round(fs * .08), cursorHeight: Math.round(fs * .74),
      style: { whiteSpace: 'pre', width: 'auto', height: 'auto' },
    };
  };
  const ts = mountTypeSequence(box, props());
  addEventListener('resize', () => ts.render(props()));
}
