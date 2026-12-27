import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { createFocusRoot } from 'focus-first';
import { keyboard } from 'focus-first/keyboard';

export const named = (name) => ({ 'data-n': name });

/** All that an app needs: no change in the components, and one line for the groups with a single `Tab` stop. */
export function start(app) {
  flushSync(() => createRoot(document.querySelector('#app')).render(app));
  window.root = createFocusRoot(document.body);
  document.querySelectorAll('[data-n^="tab-"],[data-n^="chip-"]').forEach((el) => root.item(el));
  keyboard(root);
}
