/* The few DOM features that the engine uses to search, so that thousands of screens can be tested without a browser. */
export class FakeElement {
  constructor(document, id, box, focusable) {
    Object.assign(this, {
      ownerDocument: document, id, focusable, children: [], parentElement: null, assignedSlot: null, shadowRoot: null,
      isConnected: true, localName: focusable ? 'button' : 'div', tabIndex: focusable ? 0 : -1,
      rect: { x: box.x, y: box.y, width: box.w, height: box.h },
    });
  }
  append(el) { this.children.push(el); el.parentElement = this; }
  matches(selector) { return this.focusable && selector !== ':modal'; }
  getAttribute() { return null; }
  getRootNode() { return {}; }
  getBoundingClientRect() { return this.rect; }
  checkVisibility() { return true; }
  addEventListener() {}
  removeEventListener() {}
}

/** Builds a screen of the lab: `{ page, zones: [{ el, options }], items: Map(id → element) }`. */
export function mount(screen) {
  const document = { activeElement: null };
  const page = new FakeElement(document, 'page', { x: 0, y: 0, w: 2000, h: 2000 }, false);
  const zones = new Map(screen.zones.map((z) => [z.id, { el: new FakeElement(document, z.id, z, false), options: z.options || {} }]));
  zones.forEach(({ el }) => page.append(el));
  const items = new Map(screen.items.map((i) => [i.id, new FakeElement(document, i.id, i, true)]));
  for (const i of screen.items) (zones.get(i.zone)?.el || page).append(items.get(i.id));
  return { page, zones: [...zones.values()], items };
}
