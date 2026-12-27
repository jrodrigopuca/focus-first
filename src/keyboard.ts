import { internals } from './internals.js';
import type { FocusRoot, SpatialNavigationDirection } from './types.js';

export interface KeyboardOptions {
  /** `event.key` → direction. Add the keys of your device here. */
  keys?: Readonly<Record<string, SpatialNavigationDirection>>;
  /** Values of `event.key` that stop using a field. Add the "back" key of your device here. */
  finishKeys?: readonly string[];
  /** Fewest milliseconds between moves while a key is held down. */
  repeatInterval?: number;
  /** Where to listen. By default, the document. */
  target?: EventTarget;
  /** Called when someone starts using a field, and with `null` when they finish. Use it to show the difference. */
  onUse?: (field: HTMLElement | null) => void;
}

const ARROWS: Readonly<Record<string, SpatialNavigationDirection>> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
};

const inputsExcept = (...types: string[]): string => `input${types.map((type) => `:not([type="${type}"])`).join('')}`;
const PLAIN = ['button', 'checkbox', 'file', 'image', 'reset', 'submit'];
const SEVERAL_LINES = 'textarea,[contenteditable]:not([contenteditable="false"])';
/** Fields that do something with the arrow keys. Everything else navigates. */
const FIELD = `${inputsExcept(...PLAIN)},select,[role="slider"],${SEVERAL_LINES}`;
/** Those where one writes. */
const TEXT = `${inputsExcept(...PLAIN, 'color', 'radio', 'range')},${SEVERAL_LINES}`;
const RADIO = 'input[type="radio"]';
/** Enter changes these at once: there is nothing to start or finish. */
const TOGGLE = `input[type="checkbox"],${RADIO}`;
/** Buttons that open a menu or a list. Many do it with an arrow, which here only passes over them. */
const OPENER = '[aria-haspopup]:not([aria-haspopup="false"]),[role="combobox"]';
/** Those that open something to choose from. */
const PICKER = ['select', ...['color', 'date', 'datetime-local', 'month', 'time', 'week'].map((type) => `input[type="${type}"]`)].join();

/**
 * Moves focus with the arrow keys, also over fields. Enter starts using a field, and then the arrows are for it until
 * Enter or Escape. It also checks checkboxes and radio buttons. Returns a function that stops it.
 *
 * Components handle their arrows first, except in fields, in buttons that open something and in declared items.
 */
export function keyboard(
  root: FocusRoot,
  { keys = ARROWS, finishKeys = ['Escape'], repeatInterval = 80, target = document, onUse }: KeyboardOptions = {},
): () => void {
  let previous = 0;
  /** The field that owns the arrows now. */
  let using: HTMLElement | null = null;
  /** Its list was opened by us. If a browser does not open it, the arrows change the value. */
  let listOpened = false;
  /** What is about to move focus without arrows. */
  let arriving: 'tab' | 'pointer' | null = null;

  const use = (field: HTMLElement | null): void => {
    if (field === using) return;
    using = field;
    listOpened = false;
    if (onUse) onUse(field);
  };

  const arrive = (how: 'tab' | 'pointer'): void => {
    arriving = how;
    setTimeout(() => { arriving = null; }); // the browser moves focus before this runs
  };

  /** Whether its arrows navigate, whatever the component does with them. */
  const goesFirst = (el: EventTarget | undefined): boolean => {
    if (!(el instanceof HTMLElement) || el !== root.active) return false;
    const opener = el.matches(OPENER);
    if ((opener || el.matches(FIELD)) && el.getAttribute('aria-expanded') === 'true') return false; // its list is open
    const inside = internals.get(root);
    if (inside && inside.isDeclared(el)) return true;
    return el.matches(FIELD) || (opener && !el.closest('[role="menu"],[role="menubar"]')); // there, arrows open submenus
  };

  /** Before the components see the key. */
  const onKeyDownFirst = (event: Event): void => {
    const e = event as KeyboardEvent;
    if (e.key === 'Tab') arrive('tab');
    if (keys[e.key] && goesFirst(e.composedPath()[0]) && handle(e)) e.stopPropagation();
  };

  /** Returns `true` if the key was an arrow to navigate with, even if there was nowhere to go. */
  const handle = (event: Event): boolean | void => {
    const e = event as KeyboardEvent;
    if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
    const el = e.composedPath()[0];
    const field = el instanceof HTMLElement && el.matches(FIELD) ? el : null;
    const dir = keys[e.key];

    if (e.key === 'Enter' && el instanceof HTMLElement && el === root.active && el.matches(TOGGLE)) {
      e.preventDefault(); // instead of sending the form
      if (!e.repeat) el.click();
      return;
    }
    if (field) {
      if (field !== root.active || isOpen(field)) return;
      if (field === using && listOpened) use(null); // closed without choosing anything new
      if (field === using) return whileUsing(e, field);
      if (e.key === 'Enter') {
        e.preventDefault();
        if (!e.repeat) start(field);
        return;
      }
      if (dir) e.preventDefault(); // so that passing over it changes nothing
    }

    if (!dir) return;
    if (e.repeat && e.timeStamp - previous < repeatInterval) {
      e.preventDefault();
      return true;
    }
    previous = e.timeStamp;
    if (root.move(dir)) e.preventDefault();
    return true;
  };

  function start(field: HTMLElement): void {
    use(field);
    if (field.matches(PICKER)) {
      try { (field as HTMLInputElement).showPicker(); } catch { /* before Chrome 99 */ }
      listOpened = isOpen(field);
    }
  }

  function whileUsing(e: KeyboardEvent, field: HTMLElement): void {
    const enter = e.key === 'Enter' && !field.matches(SEVERAL_LINES);
    if (enter && e.repeat) e.preventDefault(); // still held since it started
    else if (enter || finishKeys.includes(e.key)) {
      // In a text field, Enter also does what it always does, such as sending a search.
      if (!enter || !field.matches(TEXT)) e.preventDefault();
      use(null);
    }
  }

  /** A click, or typing, pasting or dictating, start using a field at once. */
  const onDirectUse = (event: Event): void => {
    const el = root.active;
    if (el && el.matches(FIELD) && !el.matches(RADIO) && event.composedPath().includes(el)) use(el);
  };
  const onChange = (event: Event): void => {
    if (listOpened && event.composedPath()[0] === using) use(null); // chosen from its list
  };
  const off = root.on('focus-change', ({ to, dir }) => {
    use(!dir && !to.matches(RADIO) && to.matches(arriving === 'pointer' ? FIELD : TEXT) && (arriving || to === using) ? to : null);
  });

  const listeners: Array<[string, (event: Event) => void, boolean?]> = [
    ['keydown', onKeyDownFirst, true], ['keydown', handle], ['pointerdown', () => arrive('pointer')], ['click', onDirectUse], ['input', onDirectUse], ['change', onChange],
  ];
  for (const [type, fn, capture] of listeners) target.addEventListener(type, fn, capture);
  return () => {
    off();
    for (const [type, fn, capture] of listeners) target.removeEventListener(type, fn, capture);
  };
}

/** Whether the list of a field is open. Before Chrome 133 there is no way to know. */
function isOpen(el: Element): boolean {
  try {
    return el.matches(':open');
  } catch {
    return false;
  }
}
