// Mounts Originkit components (unchanged) into elements of the static portfolio page.
// They all live in one bundle (../assets/peel-sticker.js) so the page loads React once.
import { createRoot } from "react-dom/client";
import PeelSticker, { type PeelStickerProps } from "./components/originkit/ui/peel-sticker";
import TypeSequence from "./components/originkit/ui/type-sequence";
import ShinyPill from "./components/originkit/ui/shiny-pill";

export function mountPeelSticker(el: HTMLElement, props: PeelStickerProps = {}) {
  const root = createRoot(el);
  root.render(<PeelSticker {...props} />);
  return () => root.unmount();
}

// Type Sequence: types the text, holds with a blinking cursor, deletes it, and repeats.
// render(props) re-renders with new props (e.g. a cursor size that follows the font size).
export function mountTypeSequence(el: HTMLElement, props: Record<string, unknown> = {}) {
  const root = createRoot(el);
  const render = (p: Record<string, unknown>) => root.render(<TypeSequence {...p} />);
  render(props);
  return { render, unmount: () => root.unmount() };
}

// Shiny Pill: one line of text with a sheen that sweeps across it on a loop.
export function mountShinyPill(el: HTMLElement, props: Record<string, unknown> = {}) {
  const root = createRoot(el);
  root.render(<ShinyPill {...props} />);
  return () => root.unmount();
}
