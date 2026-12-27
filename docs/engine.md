[← Index](../README.md)

# Spatial navigation engine

> **Status: v0.1, not published yet.** The engine **is** the product. Its API may still change.

It answers one question: *I am on this element and I press a direction; where do I go?* It must do so quickly, with real DOM focus, and without knowing the device, framework or kit.

## Model

- **Root:** one per app. Holds the active focus and the zones.
- **Zone:** a container that groups elements and can remember the last one focused. Zones can be nested.
- **Candidate:** a focusable element in a zone, measured when needed.
- **Card:** not a concept of the engine. A card with one action is an element; a card with several is a container, which can be a zone. It is never a field ([ADR-0011](adr/0011-cards-contain-elements.md)).
- **Focus point:** the position inside the current element from which the next search starts.

## How the target is chosen

The algorithm follows [CSS Spatial Navigation](https://drafts.csswg.org/css-spatial-nav-1/), our main reference ([ADR-0008](adr/0008-w3c-reference.md)). Codes such as D1 mark [documented deviations](references.md#deviations-from-the-standard).

1. The search starts from the box of the current element. If the element was removed, its last known box is used.
2. Hidden candidates and those that do not lie in the pressed direction are discarded. Two special cases:
   - **Inside the current element:** they go first, but only from the side on which they are. A button at the bottom of a card is entered with "down". Leaving it in the opposite direction returns to the card (D8).
   - **Partly overlapping it:** they count as touching neighbors, only on the side where they overlap least (D7).
3. The nearest candidate is found with the draft's formula and weights:

   ```
   distance = euclidean + displacement − alignment − √overlap
   ```

   Then, among the candidates in the **same row** as that one (or the same column, when moving sideways), the closest to the [focus point](#focus-point) wins (D1). Whatever lies beyond another box is not in the row, even if it covers part of it (D7). In short: *the draft picks the row, and the focus point picks within it.*

4. Differences of up to 1 px to the focus point are a tie, so that rounding in the browser does not decide. In a tie the smaller element wins, because it has fewer ways in, and then DOM order. Two rules refine the choice:
   - **End of the row:** if nothing is straight ahead, left and right do nothing, unless there is an element aside that none of its own neighbors would choose (D10).
   - **Lonely elements:** if nobody on the screen would choose an element that is straight ahead, it takes the place of the winner, as long as the winner has another way in (D11). Skipped with more than 100 candidates, because it looks at all of them.
5. If the zone has no candidate in that direction, or if left or right has nothing straight ahead in it while there is something nearer straight ahead outside (D9), `navnotarget` is emitted and the search climbs to the parent zone, where sibling zones compete as single boxes (D2).
6. On entering a zone with `remember`, focus goes to its last focused element.
7. If nothing is found, focus does not move and the browser can scroll as usual.

Each zone can replace steps 3 and 4 with its own `score`.

### The `cone` score

For irregular layouts where the usual rule leaves something out. Each arrow looks at a 90° sector from the center of the current element, with the vertical axis stretched 1.5 times, and takes the nearest one ahead whose center is inside.

```ts
root.zone(boardEl, { score: cone });
```

- **It reaches every element of the zone,** as long as the zone contains no other zones and no two elements share the same center. The proof comes from [published research](references.md#research-on-reaching-everything).
- **What it costs:** it jumps over more cards, and at the end of a row "right" may go to another row. That is why it is not the default.
- **In a zone that contains other zones** the score is not used, because zones compete as large boxes.
- Focus leaves the zone only when nothing is left in that direction, so D9, D10 and D11 do not apply inside it.
- `warnUnreachable` suggests it in the zones where it would help.

## Focus point

Adopted from [WICD](references.md). Picture a wide element `L` above three narrow ones:

```
┌───────────── L ─────────────┐
└─────────────────────────────┘
┌── K ──┐   ┌── M ──┐   ┌── N ──┐
```

From `N`, press up and then down. You expect to return to `N`. We tried it in the [prototype](../prototype/README.md), also with `M` placed 5 px closer to `L`:

| Rule | From K | From M | From N |
|---|---|---|---|
| Draft formula alone | K | **K** | **K** |
| Draft formula alone, `M` 5 px closer | **M** | M | **M** |
| Chrome's guide (aligned first, then nearest center) | **M** | M | **M** |
| **Draft picks the row, focus point picks within it (ours)** | K | M | N |
| Ours, `M` 5 px closer | K | M | N |

Rules:

- Moving vertically keeps the horizontal position, and moving horizontally keeps the vertical one. If the position falls outside the new element, it is moved to the nearest edge.
- It is stored relative to the element, so scrolling does not affect it.
- It resets to the center when focus arrives by other means: `Tab`, a click or `focus()`.
- With `remember`, the remembered element wins over the focus point.

## Boxes: items and zones

An item is an optional handle for one element, to build components or effects on top of the engine. Elements do not need one to receive focus. A zone is the same thing with others inside: both are **boxes**, with the same members ([ADR-0010](adr/0010-boxes.md)).

| | Item | Zone |
|---|---|---|
| `rect`, `distanceTo()` | Its box | The box of its container |
| `focused` | It has focus | Something inside has it |
| `neighbor()` | Where an arrow leads | The element or zone next to it |
| `on('focus')`, `on('blur')` | It receives or loses focus | Focus enters or leaves; moving inside does not count |
| `count` | – | Visible elements inside |

```ts
const card = root.item(cardEl);
card.on('focus', () => card.neighbor('right')?.element.classList.add('next'));

const menu = root.zone(menuEl);
menu.on('focus', () => menuEl.classList.add('open'));
menu.on('blur', () => menuEl.classList.remove('open'));
```

**`root.item()` also declares the element:** arrows reach it even with `tabindex="-1"`, as in tabs and other groups with a single `Tab` stop. See [component libraries](input.md#with-component-libraries).

**Containers that hand focus back:** some groups can receive focus, but send it to one of their members. If that happens when leaving the group, the engine remembers it and goes on to the next element.

**What can be observed is focus, not position.** Browsers do not report when an element moves, so an observed position would need constant work and could be stale ([ADR-0009](adr/0009-live-measurement.md)). `rect`, `neighbor()` and `distanceTo()` measure when they are called instead. When using them on many elements, read everything first and change styles afterwards.

## Which containers should be zones

You decide, and zones are optional. Without them the whole screen is one zone. Declare **one for each group that one sees**: a row, a menu, a grid. They hardly change where arrows lead, but they make moves faster, let `Tab` jump from group to group, and can remember or block.

Any reasonable split is fast enough. Median time per move with 2,000 cards and the CPU slowed 6×:

| Zones × cards | Move |
|---|---|
| 1 × 2,000 | 24.5 ms |
| 10 × 200 | 2.8 ms |
| 63 × 32 | 1.4 ms |
| 200 × 10 | 2.3 ms |
| 500 × 4 | 7.5 ms |

During development, `suggestZones(root)` from `focus-first/dev` looks at how the page is built and proposes containers. It changes nothing. It needs groups of usually three elements or more, so a card with two buttons is not one. It also points out zones that measure more than 200 boxes and containers that cover the elements of others.

The engine does not guess zones by itself. Deducing them from distances would require measuring the whole page, and in rows it matched the intended zones in only 51 of 150 screens.

## Performance

### Where the cost is

Median times in Chrome 159 on an Apple M1, on a synthetic page of cards. "Reading" means calling `getBoundingClientRect` on every element during a key press.

| Elements | Reading all, page unchanged | Reading all after a style change | Scoring all |
|---|---|---|---|
| 50 | 0.1 ms | 0.7 ms | < 0.001 ms |
| 500 | 0.9 ms | 1.6 ms | 0.002 ms |
| 5,000 | 5.5 ms | 5.7 ms | 0.013 ms |

With the CPU slowed 6×, reading 5,000 elements took 15 ms, about a whole frame at 60 Hz. Reading 500 took 1.3 ms, but at that scale the throttled figures are too noisy to rely on.

**Conclusions:**

- Geometry costs nothing worth optimizing.
- Reading is cheap for hundreds of elements and expensive for thousands.
- The best optimization is therefore to **measure fewer elements**, not to remember old measurements.

### Rules

1. **Measure only the zones being searched.** With 100 rows of 50 cards, a move reads one row, not 5,000 cards. Only when leaving the row are its sibling rows read, each as a single box.
2. **Measure live, once per key press.** There is no cache to go stale ([ADR-0009](adr/0009-live-measurement.md)).
3. **Read everything first, write afterwards.** Never change styles or attributes between two readings.
4. **No spatial index** such as a quadtree. Scoring is already negligible.
5. **No idle work:** no observers, timers or animation loops.

A cache remains an option if a real slow device shows it is needed.

### Budgets

| Metric | Target |
|---|---|
| Boxes read per key press | At most the candidates of the zones searched |
| Forced layouts per key press | At most 1 |
| Search time per key press, 500 candidates in one zone, CPU slowed 6× | < 4 ms (v0.1 takes 3.5 ms) |
| Size, minified and gzipped | < 6 KB (v0.1 takes 4.3 KB) |

A whole move also includes `focus()`, scrolling and `Tab` stops. Median in headless Chrome 159 on an Apple M1:

| Screen | Move | CPU slowed 6× |
|---|---|---|
| 10 zones of 50 | 0.2 ms | 1.3 ms |
| 100 zones of 50 | 0.4 ms | 2.3 ms |
| 1 zone of 500 | 0.9 ms | 5.2 ms |
| 1 zone of 5,000 | 8.6 ms | 56 ms |

## Difficult cases

| Case | Proposal |
|---|---|
| The focused element disappears | Search from its last known box; focus never stays on `body` |
| `Tab` with 500 elements | Roving tabindex: each zone is a single stop |
| Elements added or removed | Noticed without observers: the current zone is checked every time focus moves or tries to, and the others when focus enters them. If the `Tab` stop of any zone disappears, another one replaces it on the next move |
| Right-to-left languages | No special handling: the engine is geometric, and right is always right |
| Shadow DOM | Resolve the active element through open shadow roots |
| `inert` elements and modal dialogs | What the browser would refuse to focus is not a candidate. While a modal dialog is open, only what is inside it |
| Hidden elements | Discarded; their empty box at `(0, 0)` would otherwise attract focus |
| Virtualized lists | `navnotarget` fires, the app renders more and calls `focus()`. This keeps `move()` synchronous |

## API (v0.1)

The source is in `src/types.ts`.

```ts
/** Same name and values as in CSS Spatial Navigation. */
export type SpatialNavigationDirection = 'up' | 'down' | 'left' | 'right';

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Rect extends Point {
  readonly width: number;
  readonly height: number;
}

export interface Origin {
  readonly rect: Rect;
  /** Focus point, in the same coordinates as `rect`. */
  readonly point: Point;
}

/** The lowest score wins. `null` discards the candidate. */
export type Score = (from: Origin, to: Rect, dir: SpatialNavigationDirection) => number | null;

export interface FocusEvents {
  /** Fires before focus moves. Call `preventDefault()` to stop it. */
  navbeforefocus: {
    from: HTMLElement | null;
    to: HTMLElement;
    dir: SpatialNavigationDirection;
    preventDefault(): void;
  };
  'focus-change': {
    from: HTMLElement | null;
    to: HTMLElement;
    /** `null` when focus did not arrive through a direction. */
    dir: SpatialNavigationDirection | null;
  };
  /** Fires when a zone has no candidate. Call `preventDefault()` to stay in it. */
  navnotarget: { zone: Zone; dir: SpatialNavigationDirection; preventDefault(): void };
}

export type Listen = <K extends keyof FocusEvents>(
  type: K,
  listener: (event: FocusEvents[K]) => void,
) => () => void;

export interface ZoneOptions {
  /** Return to the last focused element on entry. */
  remember?: boolean;
  /** Directions through which focus cannot leave. */
  block?: readonly SpatialNavigationDirection[];
  /** Replaces the default rule inside this zone. Not used if the zone contains other zones. */
  score?: Score;
}

export interface BoxEvent<B extends Box = Box> {
  readonly box: B;
  /** `null` when no arrow was involved. */
  readonly dir: SpatialNavigationDirection | null;
}

/** What elements and zones have in common. Nothing is stored: every member measures when it is used. */
export interface Box {
  readonly element: HTMLElement;
  readonly rect: Rect;
  /** In a zone, whether focus is on something inside. */
  readonly focused: boolean;
  /** What is next to it. Does not move focus. Event handlers are not taken into account. */
  neighbor(dir: SpatialNavigationDirection): Item | Zone | null;
  /** Pixels between the edges of both. 0 if they touch or overlap. */
  distanceTo(other: Box): number;
  /** In a zone, when focus enters or leaves it. */
  on(
    type: 'focus' | 'blur',
    listener: (event: BoxEvent<this>) => void,
  ): () => void;
}

/** Optional handle for one element. */
export interface Item extends Box {
  /** Where an arrow leads from here. */
  neighbor(dir: SpatialNavigationDirection): Item | null;
}

/** A box that contains others. From outside, it competes like a large element. */
export interface Zone extends Box {
  /** Visible elements inside, including those of the zones it contains. */
  readonly count: number;
  /** Its elements go back to the zone around it. */
  dispose(): void;
}

export interface FocusRootOptions {
  /** Applies to the container itself, which is also a zone. */
  score?: Score;
}

export interface FocusRoot {
  readonly active: HTMLElement | null;
  /** Always the same object for the same element. */
  item(element: HTMLElement): Item;
  zone(element: HTMLElement, options?: ZoneOptions): Zone;
  focus(element: HTMLElement): boolean;
  /** Returns `true` if focus moved. */
  move(dir: SpatialNavigationDirection): boolean;
  on: Listen;
  /** Stops listening and restores every `tabindex`. */
  dispose(): void;
}

export declare function createFocusRoot(container: HTMLElement, options?: FocusRootOptions): FocusRoot;

/** Reaches every element of an irregular zone. */
export declare const cone: Score;

/* focus-first/keyboard */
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
export declare function keyboard(root: FocusRoot, options?: KeyboardOptions): () => void;

/* focus-first/dev */
export interface Reachability {
  readonly start: HTMLElement | null;
  readonly unreachable: readonly HTMLElement[];
  /** Zones where `score: cone` would reach them. */
  readonly coneZones: readonly HTMLElement[];
  /** `false` if the screen was too complex to check completely. */
  readonly complete: boolean;
}
export declare function warnUnreachable(root: FocusRoot, options?: { from?: HTMLElement }): Reachability;

export interface ZoneSuggestions {
  /** Containers that would work well as zones. */
  readonly add: readonly HTMLElement[];
  /** Zones where every move measures more than 200 boxes, even after adding the suggested ones. */
  readonly large: readonly HTMLElement[];
  /** Zones, or groups that would be suggested, that cover elements outside them, or the other way around. */
  readonly overlapping: readonly HTMLElement[];
}
export declare function suggestZones(root: FocusRoot): ZoneSuggestions;
```

```ts
const root = createFocusRoot(document.body);
root.zone(railEl, { remember: true });
keyboard(root);

root.on('navnotarget', ({ dir }) => {
  if (dir === 'right') loadMore();
});
```

**After v0.1:** modal layers, "back", pointer, and `linear` and `grid` strategies. The last two will only be added if geometry falls short in lists and grids.
