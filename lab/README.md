# Lab

Research scripts: they generate many screens, follow every arrow key on each one with the **real engine**, and list what goes wrong. No dependencies. Requires Node.

| File | What it does |
|---|---|
| `scenarios.js` | Generates screens. `grid:12` is always the same screen |
| `analyze.js` | Follows every key from the first element and lists the problems |
| `run.mjs` | Analyzes many screens and prints a table per rule |
| `patterns.mjs` | Reduces each failing screen to the fewest elements that still fail, and groups equal shapes |
| `viewer.html` | Opens any screen in the browser, to move around it and see its problems |
| `engine.mjs` | Loads the engine in Node with a minimal DOM |

```bash
node lab/run.mjs --n 100 --rules ours,draft,chrome
node lab/run.mjs --rules previous,previous+touch,ours --families overlap,free
node lab/patterns.mjs --kind unreachable --families overlap
open lab/viewer.html
```

## Screens

`grid`, `sparse`, `masonry`, `free`, `overlap`, `nested` (buttons inside focusable cards) and `rails` have no zones. `rails-zones`, `grids-zones`, `app-zones` and `panels-zones` do.

`llama` repeats one hard case with variations: a small card right below a wide one, with others nearby but aside. It comes from `free:2180`. It is built to fail, so it is left out of the totals below.

## What we look for

**Reach every element, in as few moves as possible.** Not being able to undo a move is often natural: the nearest element in one direction does not always have the origin as its own nearest. It is measured, but it is not a goal.

| Column | Meaning |
|---|---|
| unreachable | No sequence of keys reaches it from the first element |
| trapped | It can be reached, but not from everywhere |
| steps | Moves between two elements by the shortest route, on average over every pair |
| ideal | The same if each arrow could take you to any neighbor in plain sight. No fixed rule can fully get there |
| farthest | Moves between the two elements that are farthest apart, average per screen |
| direct % | How often a person arrives by pressing the obvious arrow towards what they see |
| direct steps | Moves that person needs |
| skipped | A move jumps over something that was straight ahead |
| boxes | Boxes read per key press, on average |
| undone % | The opposite key goes back |

`patterns.mjs` accepts these kinds: `unreachable`, `trapped`, `detours`, `skipped`, `lost`, `noReturn` and `oneWay`.

## Findings (2026-12-26)

300 screens of each family (3,300 in total, 106,317 elements), with seeds that were not used to design anything:

| | Unreachable | Trapped | Steps (ideal 2.58) | Direct % | Skipped |
|---|---|---|---|---|---|
| **Ours** | **0** | **0** | 3.47 | **99.4** | 129 |
| Ours, before the improvements | 99 | 16 | 3.54 | 95.2 | 682 |
| Draft alone | 134 | 24 | 3.54 | 95.1 | 0 |
| Chrome's guide | 5,460 | 10 | **3.26** | 98.3 | 0 |

**Read this with care:** 5,267 of the elements that Chrome's guide does not reach are buttons inside cards, a case that its text does not cover. Those pairs are missing from its steps, which look shorter than they are. Without that family it leaves 193 elements out. In a larger sample of 710,457 elements, ours left out none and trapped 1. Part of that sample was used to design `lonely`. In another 11,000 screens, all new, ours left out 3.

### Improvements adopted

| Name | Pattern found | Rule |
|---|---|---|
| `touch` | A card that covers 2 px of another one's bottom edge also answered to "left" and hid its real neighbor | An overlapping card counts only on the side where it overlaps least |
| `inside` | In a card with buttons, even "up" entered a button at the bottom, and there was no way back to the card | Inner elements have a side, and leaving goes back to the card |
| `firstRow` | A tall card stretched the row, and focus jumped over other cards | Whatever lies entirely beyond another box is not in the row |
| `behind` | A text field that covered 2 px of the next button counted as in the same row, so focus skipped it for the button, which was better aligned | A box that partly covers another one, but lies mostly beyond it, is not in the same row |
| `small` | When the focus point falls in the middle of a gap, the same card always lost the tie | In a tie the smaller one wins, because it has fewer ways in |
| `exit` | Inside a zone, left and right went to a card aside although there was one straight ahead just outside | With nothing straight ahead in its zone, left and right leave it for something nearer straight ahead. Not up or down, because of incomplete last rows |
| `end` | From the last card of a row, "right" went up to the row above, and a person who insisted went round in circles | With nothing straight ahead, left and right do nothing. The exception is a card that none of its own neighbors would choose |
| `lonely` | A small card below a wide one: each neighbor prefers another card, so nobody chooses it | If nobody on the screen chooses a card that is straight ahead, it takes the place of the winner, as long as the winner has another way in. Only with up to 100 candidates |

`touch` and `inside` give nearly all the improvement in steps. In screens without overlaps or inner buttons, steps stay practically the same and jumps disappear. `end` costs about 1 % more steps.

`behind` was found later, by a test that failed on Linux because its fields are wider there. With 300 new screens of each family, and 900 of `overlap` and `nested`, nothing changes where boxes do not overlap. In `overlap`, steps grow 1.4 %. In 900 screens of rows whose fields spill over the next one, unreachable elements go from 3 to 0, obvious arrows from 97.9 % to 99.0 %, and steps grow 2.7 %.

### The Llama case

Llama had four neighbors, and each one preferred another card: Dolphin chose Turtle, Pig chose Rooster, and so on. In 1,000 variations:

- The isolated cards were almost always small: 20 of 22 were among the smallest third of their screen.
- Helping every card that its neighbors ignore made things worse (from 22 unreachable to 41, or to 273 when cards aside counted too). Helping only those that **nobody on the screen** chooses left 2.
- With 1,000 new variations, `lonely` went from 20 to 10; the draft leaves 27 and Chrome's guide 37. A larger sample was less generous: from 103 to 80 in 5,000.
- The 10 left in the first sample are another pattern: **islands**, groups of 2 to 4 cards that only choose each other.

### Screens with zones

The same 300 seeds per family:

| | Steps | Direct % | Boxes read |
|---|---|---|---|
| Irregular panels: **ours** | 4.86 | **97.5** | **13.8** |
| Irregular panels: Chrome's guide | **4.54** | 94.5 | 67.9 |
| Menu, bar and content: **ours** | 3.35 | **99.3** | **18.1** |
| Menu, bar and content: Chrome's guide | **3.30** | 99.0 | 28.7 |
| Rows: **ours** | 3.17 | **100** | **8.6** |
| Rows: Chrome's guide | **3.06** | 99.9 | 22.9 |
| Grids with an incomplete last row: **ours** | 3.87 | **100** | **12.7** |
| Grids with an incomplete last row: Chrome's guide | **3.62** | 99.3 | 32.3 |

In rows we need slightly more steps on purpose: "down" always goes to the next row, even if it is scrolled aside. For the same reason, in a grid with an incomplete last row "down" goes to its last card, in 2,526 of 2,526 cases, and from there "right" does nothing, in 918 of 918.

### Tried and rejected

| Idea | Why not |
|---|---|
| `back`: the opposite key returns to where you were | Every move can be undone, but reaching the rest takes more moves, and the obvious arrows fail more often (96.5 % against 98.5 %) |
| What is straight ahead always wins, however far | 1.5 % fewer steps, but it leaves elements unreachable |
| Opening sibling zones from the nearest to the farthest, until none can hold anything better | It reads few boxes, but "down" can jump over a whole row whose cards are scrolled aside |
| Straight ahead first, except for elements that nobody reaches in a straight line | 5 % fewer steps in chaotic screens, but the obvious arrows fail more often, it leaves its row for a card beside it, and it isolates 2 elements in 400 screens |
| Left and right never go aside, without exceptions | It left 1 element unreachable in 3,300 screens |
| Other sideways weights in the draft's formula | From 1 to 30, steps change by about 1 %. The draft's weights stay |

### Under study: priority for small cards

Not in the engine. Two ways, on new screens (5,000 `llama` and 11,000 ordinary):

| | Unreachable, `llama` | Direct %, `llama` | Unreachable, ordinary | Skipped, ordinary |
|---|---|---|---|---|
| Ours | 80 | 94.4 | 3 | 398 |
| Within the row, a clearly smaller card (70 % or less) wins if it is up to 40 px worse placed | 62 | **94.9** | 2 | 472 |
| The same, and small cards also count as nearer when choosing the row | **31** | 94.7 | 2 | 784 |

- Steps and direct % in ordinary screens stay practically the same.
- With 60 px instead of 40, the obvious arrows fail more in ordinary screens (99.3 % against 99.4 %) and cards with buttons need 5 % more steps. With 120 px, 7 elements are left out in 2,200 screens.
- Counting small cards as nearer sends Dolphin back to Turtle, which is also small, instead of Llama. Llama is still reached, but only from Squid.
- Size does not replace `lonely`: without it, the second row leaves 68.

### Tried, not in the engine: size only for islands

An island is a group of up to 4 cards that cannot be reached from the current one. When there is one straight ahead, it wins if it is smaller than the usual winner and the winner has another way in. On new screens:

| | Unreachable, 5,000 `llama` | Slowest 1 % of choices, 99 cards | Slowest choice |
|---|---|---|---|
| Ours | 49 | 0.06 ms | 0.7 ms |
| Ours, then islands | 35 | 3.5 ms | 10 ms |

- Used **instead of** `lonely`, it did better (13 against 45 in 5,000 `llama` screens; 3 against 7 in 11,000 ordinary ones), but it isolated Llama again in its reduced case, and jumps rose from 374 to 533.
- Times were taken on a fast computer. A slow TV would go over the 4 ms budget.

### Tried, not in the engine: the screen as a matrix

| | Direct %, ordinary | Unreachable, `llama` |
|---|---|---|
| **Rows without gaps:** each card has a row and an index | about 86 (ours: 99) | 0 in 100 screens (ours: 3) |
| **With gaps:** a card fills every cell it covers, and distance is counted in cells | 98.8 (ours: 99.5) | 327 in 1,000 screens (ours: 16) |

- Without gaps and without zones, everything can be reached by construction: left and right walk the whole row, and up and down visit every row. But a tall card belongs to one row only, so arrows often ignore what is beside it.
- With gaps it feels natural, but the guarantee is lost: a card surrounded by empty cells may have no way in.
- In regular grids and rows it matches ours. As a safety net only for islands it made things worse (from 22 unreachable to 106).

### Available as an option: the cone rule, which reaches everything

In the engine as `score: cone`, with the vertical axis stretched 1.5 times ([how it works](../docs/engine.md#the-cone-score)). Compare it with `node lab/run.mjs --rules ours,cone`, or choose it in the viewer. A clear case is `llama:500299`, where our rule leaves out Tiger and Frog.

The first table shows the plain cone, without stretching.

Known in geometry as the directed Theta-4 graph ([sources](../docs/references.md#research-on-reaching-everything)). Each arrow looks at a 90° sector from the center of the current element. Among the elements whose center is inside, the one that is least far ahead wins.

| | Unreachable, ours | Unreachable, cone | Direct %, ours | Direct %, cone |
|---|---|---|---|---|
| `llama`, 5,000 screens | 70 | **0** | 94.2 | **99.5** |
| `free`, 100 screens | 0 | 0 | 97.8 | **98.3** |
| `sparse`, 100 screens | 0 | 0 | **98.8** | 94.9 |
| `grid`, 100 screens | 0 | 0 | **99.9** | 98.1 |
| `rails-zones`, 100 screens | 0 | 0 | **100** | 67.3 |
| `grids-zones`, 100 screens | 0 | 0 | **100** | 87.3 |
| `app-zones`, 100 screens | 0 | **118** | **99.1** | 87.3 |

- In the 12,000 screens without zones of the larger sample (248,744 elements) it left out none.
- The guarantee is for one flat set of elements. It is lost between zones, which compete as large boxes.
- It ignores widths, so it jumps over more cards, and "right" at the end of a row may go to another row.
- As a safety net for islands of up to 8 cards inside our rule, it left 5 unreachable instead of 52 (3,000 `llama` screens). Its cost has not been measured.

Compare them with `node lab/cone.mjs 100 1 free,llama ours theta yao`.

#### The rest of the family

The table above uses the cone also between zones. If our rule makes those jumps and the cone works only inside each zone, most of the loss disappears: `rails-zones` goes from 67.3 % to 100 %.

The proof holds for any set of points, so the points can be moved before applying it. We stretched the vertical axis, which makes left and right keep to their own row, and we also used the row number of the matrix as the vertical position. New screens, 200 per family (2,200 in total) and 4,000 of `llama`:

| | Unreachable, `llama` | Direct %, `llama` | Unreachable, ordinary | Direct %, ordinary | Steps, ordinary | Skipped, ordinary |
|---|---|---|---|---|---|---|
| Ours | 64 | 94.6 | 0 | **99.4** | 3.47 | **74** |
| Cone (Theta-4, also called semi-Yao) | **0** | **99.5** | 1 | 98.5 | 3.49 | 3,193 |
| Cone, vertical × 1.5 | **0** | 98.6 | 1 | 99.3 | **3.46** | 1,962 |
| Cone, vertical × 2 | **0** | 95.9 | 0 | 98.6 | 3.49 | 3,397 |

- The 12 variants tried left out nothing in screens without zones, as the theory says. The 1 left out is in `panels-zones`, because focus could leave a zone early (D9). The option in the engine does not do that, and leaves out none in the same screens.
- Shortest straight line (Yao-4), or a price for going aside, give almost the same as the plain cone.
- With row numbers the guarantee also holds, but the obvious arrows fail more (89 to 91 %).
- The cone breaks two decisions about incomplete last rows. With × 1.5, "right" on the last card does nothing in 45 of 918 cases (ours: all), and "down" goes to the last card in 317 of 2,526 (ours: all).
- Yao-Yao was not tried: it removes links from Yao, and here every link is a possible way in.

### Where to improve next

1. **Chaotic screens** (`free` and `sparse`) have no zones, so `exit` does not help them. Almost every idea that saved steps isolated elements or made the obvious arrows fail more. It looks like a real trade-off, and we chose reaching everything.
2. **Islands:** groups of cards that only choose each other. None in 3,300 ordinary screens; 4 in 1,000 `llama` screens.
3. **Skips between zones:** 120 in 300 panel screens, because zones are compared as single boxes (D2).

## Limits

- The screens are invented. Frequencies say which rule is better, not how often a real page fails.
- BBC LRUD Spatial is not included, because it needs a complete DOM.
- `remember`, `block` and event handlers are not explored.
- The results in Node were compared with Chrome 159 on 180 runs: 179 were equal, and one differed by a single intermediate position because of rounding.
