import type { FocusRoot, SpatialNavigationDirection } from './types.js';

export interface KeyboardOptions {
  /** `event.key` → direction. Add the keys of your device here. */
  keys?: Readonly<Record<string, SpatialNavigationDirection>>;
  /** Fewest milliseconds between moves while a key is held down. */
  repeatInterval?: number;
  /** Where to listen. By default, the document. */
  target?: EventTarget;
}

const ARROWS: Readonly<Record<string, SpatialNavigationDirection>> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
};

/** Inputs that do nothing with arrow keys. In the others, the arrows belong to the field. */
const PLAIN_INPUTS = ['button', 'checkbox', 'file', 'image', 'reset', 'submit'].map((type) => `:not([type="${type}"])`).join('');
const OWNS_ARROWS = `input${PLAIN_INPUTS},textarea,select,[contenteditable]:not([contenteditable="false"]),[role="slider"]`;

/** Moves focus with the arrow keys. Returns a function that stops it. */
export function keyboard(
  root: FocusRoot,
  { keys = ARROWS, repeatInterval = 80, target = document }: KeyboardOptions = {},
): () => void {
  let previous = 0;
  const onKeyDown = (event: Event): void => {
    const e = event as KeyboardEvent;
    const dir = keys[e.key];
    if (!dir || e.defaultPrevented || e.isComposing || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
    const el = e.composedPath()[0];
    if (el instanceof Element && el.matches(OWNS_ARROWS)) return;
    if (e.repeat && e.timeStamp - previous < repeatInterval) {
      e.preventDefault();
      return;
    }
    previous = e.timeStamp;
    if (root.move(dir)) e.preventDefault();
  };
  target.addEventListener('keydown', onKeyDown);
  return () => target.removeEventListener('keydown', onKeyDown);
}
