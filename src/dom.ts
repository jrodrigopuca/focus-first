/* DOM helpers that see through open shadow roots. */
import type { Rect } from './types.js';

/** `:disabled` also covers controls inside a disabled fieldset. A single selector, because it runs on every element. */
const FOCUSABLE = ['a[href]', 'button', 'input', 'select', 'textarea', '[tabindex]'].map((s) => `${s}:not(:disabled)`).join();

export function parentOf(el: Element): Element | null {
  if (el.assignedSlot) return el.assignedSlot;
  if (el.parentElement) return el.parentElement;
  return (el.getRootNode() as Partial<ShadowRoot>).host || null;
}

function childrenOf(el: Element): ArrayLike<Element> {
  if (el.shadowRoot) return el.shadowRoot.children;
  if (el.localName === 'slot') {
    const assigned = (el as HTMLSlotElement).assignedNodes().filter((n): n is Element => n.nodeType === 1);
    if (assigned.length) return assigned;
  }
  return el.children;
}

/** Visits every element below `el`, in order. Returning false skips what is inside. */
export function walk(el: Element, visit: (el: HTMLElement) => boolean): void {
  const children = childrenOf(el);
  for (let i = 0; i < children.length; i++) {
    const child = children[i] as HTMLElement;
    if (visit(child)) walk(child, visit);
  }
}

export function deepActive(doc: Document): HTMLElement | null {
  let el = doc.activeElement;
  while (el && el.shadowRoot && el.shadowRoot.activeElement) el = el.shadowRoot.activeElement;
  return el as HTMLElement | null;
}

export function isWithin(el: Element, ancestor: Element): boolean {
  for (let n: Element | null = el; n; n = parentOf(n)) if (n === ancestor) return true;
  return false;
}

export const isFocusableElement = (el: Element): boolean => el.matches(FOCUSABLE);

export function isVisible(el: HTMLElement, rect: Rect = el.getBoundingClientRect()): boolean {
  if (!rect.width || !rect.height) return false;
  return typeof el.checkVisibility === 'function'
    ? el.checkVisibility({ visibilityProperty: true })
    : getComputedStyle(el).visibility === 'visible';
}
