# Changelog

Follows [Semantic Versioning](https://semver.org). Before 1.0, a minor version may change the API.

## 0.1.1

- Tested in Firefox and in WebKit, the engine of Safari.
- Fixed: in Firefox, a native dialog could open with focus on itself, or on the button used last time, instead of the first one.
- Fixed: inside a focusable container, an arrow could skip an element that stuck out by a fraction of a pixel.
- Fixed: from the middle of a group that hands focus back to its members, as those of Radix do, an arrow could move sideways instead of leaving.

## 0.1.0

First version, experimental.

### `focus-first`

- `createFocusRoot(container)` moves real DOM focus in four directions with `move(dir)`. It follows the CSS Spatial Navigation draft, with documented deviations.
- `root.zone(element)` groups elements. A zone can remember where it was left, block directions and be nested.
- `root.item(element)` and zones share the same members: `rect`, `focused`, `neighbor(dir)`, `distanceTo(other)` and `on('focus' | 'blur')`.
- `root.item(element)` also declares an element with `tabindex="-1"`, so that arrows reach every tab or chip of a group.
- `score: cone` reaches every element of an irregular zone.
- Events: `navbeforefocus`, `navnotarget` and `focus-change`.
- One `Tab` stop per zone, updated as focus moves, without observers.
- Works inside open shadow roots, and skips hidden, disabled, inert and `aria-hidden` elements. Stays inside an open modal dialog.

### `focus-first/keyboard`

- `keyboard(root)` moves focus with the arrow keys, also over form fields, custom sliders and closed menu buttons.
- `Enter` starts using a field and `Enter` or `Escape` ends it. It also changes checkboxes and radio buttons.
- Keys, "back" keys and repetition rate can be configured.
- Works with component libraries: tested with matekit and Radix.

### `focus-first/dev`

- `warnUnreachable(root)` points out elements that no arrow reaches.
- `suggestZones(root)` proposes which containers to declare as zones.

### Known limits

- Tested in Chrome on a computer. Not yet on a TV, nor in Safari or Firefox.
- Before Chrome 105, an open modal dialog cannot be detected: set `inert` on the rest of the page.
- A single zone with thousands of elements is slow on weak devices. Split it into zones.
