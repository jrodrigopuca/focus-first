# Prototype

Throwaway code to answer the questions in the [roadmap](../docs/roadmap.md). **Not the library.** No build step and nothing to install: open `index.html` in a browser. The exception is `cards.html`, which uses the v0.1 source and needs `npm run dev`.

| Page | What it is for |
|---|---|
| `index.html` | Move with the arrow keys and compare four engines on each key press |
| `gallery.html` | Full page of cards of different sizes. Layouts are numbered, so an odd move can be reported and reproduced. Warns about cards that cannot be reached: try layout 4 with LRUD Spatial |
| `items.html` | Cards that light up where each arrow would take you, built with `root.item()` |
| `cards.html` | Cards with several elements, and two rules for the arrow keys inside a field: the chosen one, now in the keyboard adapter, and the rejected one. Open `/prototype/cards.html` with `npm run dev` |
| `tests.html` | 16 geometry cases for the four engines, 22 behavior checks for ours, and reachability on 100 random layouts |
| `bench.html` | Boxes read and time, with 500 and 5,000 elements |
| `framework.html` | The same engine with Vue, loaded from a CDN |

The engines are ours, the W3C draft's formula alone, the rule in Chrome's guide (both written by us from their text) and [BBC LRUD Spatial](https://github.com/bbc/lrud-spatial) 0.0.18, included in `vendor/` under its Apache-2.0 license.

## Results (2026-12-26)

Headless Chrome 159 on an Apple M1.

### E1 · Where focus goes

| | Ours | Draft alone | Chrome's guide | LRUD Spatial |
|---|---|---|---|---|
| Expected target | **16 of 16** | 12 of 16 | 9 of 16 | 10 of 16 |

**Read this with care:** we chose the cases, five of them test returning to the origin, and our engine was adjusted twice after failing one. The random layouts below are a fairer comparison, because nobody picked them.

| 200 random layouts, 2,360 elements | Unreachable | Only one way in | Moves that can be undone |
|---|---|---|---|
| **Ours** | **0** | **4** | **97 %** |
| Ours, previous version | 4 | 0 | 98 % |
| Draft alone | 0 | 237 | 81 % |
| Chrome's guide | 0 | 141 | 87 % |
| LRUD Spatial | 1 | 255 | 81 % |

The average number of steps to reach an element is practically the same for all of them (2.3).

**The gallery is more irregular.** It has 48 cards of 1–4 columns and 1–3 rows. In its first 20 layouts (960 cards):

| | Unreachable | Only one way in | Moves that can be undone |
|---|---|---|---|
| **Ours** | **0** | **0** | **98 %** |
| Draft alone | 0 | 77 | 79 % |
| Chrome's guide | 0 | 50 | 85 % |
| LRUD Spatial | 3 | 76 | 79 % |

A simulation of our rule on another 700 layouts (200 of the gallery, 300 of the smaller grid and 200 with free positions) found no unreachable elements either. With free positions, 86 % of moves can be undone.

**Correction:** an earlier version of this page said that Parrot, Squid, Whale and Lion could not be reached with our engine. That was a measuring error. The path shown in the gallery's footer widened the page as it grew, so the cards changed size during the exploration. Every card of layouts 1 to 10 has since been reached with real key presses.

**How our rule evolved:**

1. *Straight ahead of the focus point first.* Something 500 px away beat something 20 px away and slightly to the side.
2. *Focus point as the origin of the formula.* It fixed that case, but **Small A**, right below **Big**, was skipped in favor of an element further down. Reaching it took five moves, and with a taller **Cut** it became unreachable. Found by hand in `index.html`.
3. *Current:* **the draft picks the nearest row, and the focus point picks within that row.** Small A is one move away from Big. Differences of up to 1 px to the focus point count as a tie, so the browser's rounding no longer decides when the point falls in the middle of a gap.

The engine was improved again later with the [lab](../lab/README.md): see its adopted and rejected ideas. The tables on this page were measured before that.

**Tried and rejected:** choosing among everything directly visible in that direction. It can be undone slightly more often (91 % against 86 % with free positions), but it skips Small A again.

### Unreachable elements

`FF.warnUnreachable(root)` follows every arrow key from one element and warns in the console about those never reached. It neither moves focus nor emits events. It took up to 90 ms for 48 cards, so it is for development only. It ignores zone memory and event handlers, so an element reached only through a `navbeforefocus` redirect is reported as unreachable.

### E2 · Cost

Search time and worst key press, with the CPU slowed 6×:

| Elements | Layout | Engine | Boxes read | Search | Worst key press |
|---|---|---|---|---|---|
| 500 | one zone | ours | 500 | 4.3 ms | 9.7 ms |
| 500 | one zone | LRUD | 962 | 3.4 ms | 5.5 ms |
| 500 | rows of 50 | **ours** | **109** | **0.7 ms** | **2.7 ms** |
| 500 | rows of 50 | LRUD | 903 | 1.8 ms | 5.5 ms |
| 5,000 | one zone | ours | 5,000 | 49 ms | 58 ms |
| 5,000 | one zone | LRUD | 9,852 | 38 ms | 48 ms |
| 5,000 | rows of 50 | **ours** | **199** | **1.2 ms** | **3.6 ms** |
| 5,000 | rows of 50 | LRUD | 9,903 | 19 ms | 41 ms |

- **Zones are what makes it fast.** With them, 5,000 elements cost the same as 500.
- **Without zones we have no advantage,** and 5,000 elements in a single zone are too slow for any engine.
- Moving inside a row costs about the same with ours and LRUD (median 1.5–1.7 ms). The difference appears when leaving it.
- The 4 ms budget for 500 elements in one zone is **narrowly missed**.

### E3 · Agnostic

Passed: plain HTML, Vue and a button inside an open shadow root work with the same engine. With Vue, loading more cards at the end of a row and removing the focused card also work. New elements need a `refresh()` call to join the single `Tab` stop, which is not in the API draft.

### E4 · Screen reader

Passed with VoiceOver, by hand, in the v0.1 demo: each card is read when focus arrives, for example "Crab, button". NVDA is pending.

## Not covered

Slow devices, browsers other than Chrome, right-to-left pages, and scrolling the page by other means after the focused element is removed.
