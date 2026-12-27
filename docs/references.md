[← Index](../README.md)

# Standards and prior art

Checked on **2026-12-26**. There is **no finished standard** for spatial navigation on the web, but there is an active draft, a related HTML proposal and decades of experience on native platforms.

## Web standards

| Reference | Status | What it covers |
|---|---|---|
| [CSS Spatial Navigation](https://drafts.csswg.org/css-spatial-nav-1/) | **Active.** Editor's Draft of 23 December 2026. The [published version](https://www.w3.org/TR/css-nav-1/) is still from 2019 | Our main reference: processing model, events and distance formula |
| [`focusgroup`](https://open-ui.org/components/scoped-focusgroup.explainer/) | HTML proposal, with an open pull request. Chrome Status lists it as a developer trial, behind a flag, since 150, with a positive signal from Firefox and none from Safari | Arrow keys inside **one** widget: single tab stop, memory and wrapping. Not spatial |
| [CSS UI 4, `nav-up` and siblings](https://www.w3.org/TR/css-ui-4/) | Working Draft, 20 January 2026 | Lets the author name the target for a direction by hand |
| [WICD, section 6](https://www.w3.org/TR/WICD/#focus-handling) | Discontinued, 2010 | Origin of the focus point |
| [ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/) | W3C guidance | Roles and expected keys for each widget |

The `focusgroup` explainer states that it and CSS Spatial Navigation are meant to work together: the first inside a widget, the second across the document. **Our engine sits on the spatial side.**

## Guides and native platforms

| Reference | Idea worth taking |
|---|---|
| [Chrome's spatial navigation guide](https://github.com/GoogleChrome/modern-web-guidance-src/blob/main/guides/ui-behaviors/spatial-navigation/guide.md) | Aligned candidates first; measure live; let the browser scroll when there is no target |
| [Android `FocusFinder`](https://developer.android.com/reference/android/view/FocusFinder), also in Jetpack Compose | The "beam": what lies straight ahead beats what is merely close. Otherwise, `13 × major² + minor²` |
| [Windows `XYFocusNavigationStrategy`](https://learn.microsoft.com/en-us/windows/apps/develop/input/focus-navigation) | Three selectable strategies: projection, distance along the axis and Manhattan distance |
| [tvOS focus engine](https://developer.apple.com/documentation/uikit/about-focus-interactions-for-apple-tv) | `UIFocusGuide`: invisible regions that redirect focus. The exact algorithm is not documented in the pages we found |

**Two patterns repeat.** Being straight ahead matters more than being close, and platforms offer a **manual way to set the target**: `nav-*` in CSS, `nextFocus*` in Android and `UIFocusGuide` in tvOS. Ours is the `navbeforefocus` event; whether we need something simpler is question P-14.

## What we adopt

| Idea | Source | In our engine |
|---|---|---|
| Remember where you entered an element, and leave from there | WICD | [Focus point](engine.md#focus-point) |
| Straight ahead first | Chrome, Android, Windows | Only through the focus point |
| Search the local group first, then its container | CSS Spatial Navigation | Zones |
| If the focused element disappears, search from its last box | CSS Spatial Navigation | Restoration |
| Cancelable events before moving and when there is no target | CSS Spatial Navigation (`navbeforefocus`, `navnotarget`) | Same names |
| Distance formula, with its weights | CSS Spatial Navigation | Step 3 of the algorithm |
| Skip hidden elements | Chrome | Candidates |
| Measure on each key press | Chrome | [ADR-0009](adr/0009-live-measurement.md) |

## Deviations from the standard

CSS Spatial Navigation is our main reference ([ADR-0008](adr/0008-w3c-reference.md)). This is the complete list of places where we knowingly depart from its draft of 23 December 2026.

| # | The draft | Ours | Reason | Checked in |
|---|---|---|---|---|
| D1 | The starting point is unset when focus moves | The [focus point](engine.md#focus-point) is kept between moves, and chooses between candidates in the row picked by the draft | The draft's formula alone fails 4 of the 5 return-to-origin cases in the [prototype](../prototype/README.md) | E1: passed |
| D2 | On climbing to a container, every focusable element inside it is a candidate | Sibling zones compete as single boxes | Far fewer boxes to measure ([ADR-0009](adr/0009-live-measurement.md)) | E1, E2 |
| D3 | Scroll containers become groups automatically | Zones are declared | Discovering them requires reading styles | E1 |
| D4 | By default, visible elements first, then scroll | Off-screen elements are candidates and the page follows focus | In focus-first interfaces, focus leads. The draft offers this too, as `spatial-navigation-action: focus` | E1 |
| D5 | Elements with a negative `tabindex` are skipped | The same, except those our own roving tabindex set to `-1` | Otherwise `Tab` would stop on every element | E4 |
| D6 | If a container has a single candidate, it is chosen without checking its direction, and the search only climbs when there are no candidates at all | Direction is always checked, and the search climbs when nothing lies that way | Read literally, pressing right could move focus left. Probably an oversight in the draft, worth reporting to the CSS Working Group | E1: passed |
| D7 | Any candidate that partly overlaps the current element goes first in every direction in which it advances | It counts only on the side where it overlaps least, also when deciding which boxes are in the same row | An overlap of 2 px could hide the real neighbor and leave it unreachable | [Lab](../lab/README.md): 120 unreachable elements down to 0 in overlapping cards |
| D8 | Elements inside the current one are entered from any direction | They are entered from the side on which they are, and leaving returns to the outer element | Every arrow entered the card's button, and there was no way back to the card | [Lab](../lab/README.md): 20 % fewer steps in cards with buttons |
| D9 | A container is only left when it has no candidates | Left and right also leave it when nothing in it is straight ahead and there is something nearer straight ahead outside | In irregular panels, the obvious arrow failed 9 % of the time | [Lab](../lab/README.md): down to 2.5 %, together with D10 |
| D10 | Left and right may go to an element of another row | With nothing straight ahead they do nothing, unless the element aside would otherwise be left out | At the end of a row, "right" went up to the row above | [Lab](../lab/README.md): in grids with an incomplete last row the obvious arrows work 100 % of the time |
| D11 | The nearest element always wins | An element straight ahead that nobody else chooses wins over one that has another way in | Small cards below wide ones could not be reached | [Lab](../lab/README.md): 22 % fewer unreachable elements in the hardest screens |
| D12 | In a field, arrows move the caret, and move focus when it cannot go any further | Arrows move focus until `Enter` starts using the field | One rule that also works for lists and sliders ([ADR-0012](adr/0012-enter-uses-fields.md)). It is in the keyboard adapter, not in the engine | By hand, in `prototype/cards.html` |

**Additions,** not covered by the draft: `remember` (also present in `focusgroup`), `block`, `focus-change` and a replaceable score. All are optional.

**Vocabulary:** our *zone* is the draft's *spatial navigation container*.

## Research on reaching everything

If every element is a point and each arrow leads to its nearest neighbor in a 90° sector, the result is a *directed Theta-4* or *Yao-4* graph. They differ in what "nearest" means: least far ahead, or shortest straight line.

- [On the Spanning and Routing Ratio of Directed Theta-Four](https://arxiv.org/abs/1808.01298) (Bose, De Carufel, Hill and Smid; SODA 2019): a route between any two points using only those four links, at most 17 times longer than the straight line. So everything can be reached. For simplicity it assumes that no points are aligned.
- [On the Spanning and Routing Ratios of the Yao-Four Graph](https://drops.dagstuhl.de/entities/document/10.4230/LIPIcs.ISAAC.2024.15) (Bose, Hill, Smid and Tuttle; ISAAC 2024): the same for Yao-4. Only the abstract was read.
- [Strong Connectivity in Directional Nearest-Neighbor Graphs](https://epubs.siam.org/doi/10.1137/0602049) (Flinchbaugh and Jones, 1981): the oldest one found on this question. Paywalled, not read.
- [Mozilla bug 67684](https://bugzilla.mozilla.org/show_bug.cgi?id=67684) (2001): proposes the same rule for links and claims that none is left out, without a proof.
- [Semi-Yao graph](https://en.wikipedia.org/wiki/Semi-Yao_graph): with one neighbor per cone, another name for the Theta graph.
- [Yao-Yao graph](https://arxiv.org/abs/1206.3628): a Yao graph with fewer links, to limit how many arrive at each point.

Our screens have boxes, not points, so the proof covers their centers. Results in the [lab](../lab/README.md).

## Advice for ordinary pages

Chrome's guide recommends arrow-key navigation only inside composite widgets with suitable roles. On a TV, arrow keys are the only input and it makes sense across the whole app. **On ordinary pages Chrome's advice applies,** and our guides must say so.

## Arrow keys in form fields

How others let someone with only arrow keys leave a field:

| Source | Text fields | Other controls |
|---|---|---|
| [CSS Spatial Navigation](https://drafts.csswg.org/css-spatial-nav-1/) | Arrows move the caret. When it cannot move any further that way, they move focus | – |
| [Jetpack Compose](https://developer.android.com/develop/ui/compose/touch-input/focus/focus-in-text-fields) (Android) | The same: at the start or end, or on the last line, the next press leaves. On a TV, "back" closes the on-screen keyboard and then arrows leave | – |
| [Sandstone](https://github.com/enactjs/sandstone/blob/develop/Input/InputFieldSpotlightDecorator.js) (LG) | Up and down always leave. Left and right leave with the caret at the edge. By default, a field is focused first and edited after pressing Enter | Up and down do not change number fields |
| [Tizen](https://developer.samsung.com/smarttv/develop/guides/user-interaction/keyboardime.html) (Samsung) | The on-screen keyboard takes the arrows. Its "done" and "cancel" keys reach the page, which removes focus from the field | – |
| [Windows](https://learn.microsoft.com/en-us/windows/apps/develop/input/gamepad-and-remote-interactions) (Xbox) | – | *Focus engagement*, for example in sliders: one button starts using the control and another one ends it |

## Distance formulas, for comparison

```
WICD     dotDist + dx + dy + 2 × (xdisplacement + ydisplacement) − √overlap
CSS      euclidean + displacement − alignment − √overlap
Android  13 × major² + minor²
Chrome   gap + w × centerOffset, with w ≥ 2 (only if nothing is aligned)
```
