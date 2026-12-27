[← Index](../README.md)

# Roadmap

The engine comes first, fast and agnostic. Everything else waits. There are no dates: progress follows exit criteria, with room to experiment.

| Phase | Deliverable | Exit criteria |
|---|---|---|
| **1 · Throwaway prototype** | Minimal engine in the browser, compared with existing ones | The four experiments have written results |
| **2 · Engine v0.1** | Engine and keyboard, published as experimental | Budgets met and checked in CI; deviations from the standard reviewed against its latest draft; an existing component kit can be navigated without changing the engine |
| **3 · Visualizer** | Overlay that draws candidates, scores and zones | It explains why focus went to one element and not another |
| **4 · Experiments** | One or two ideas from the list below | They are fun, and did not require changes to the engine |

**Later, in no particular order:** layers and "back", pointer, gamepad, [platform](platforms.md) adapters, tokens, components and glasses.

## Phase 1: what the prototype must show

Code to learn from, not to keep. **Status:** all four are done, with [written results](../prototype/README.md). E4 was done with VoiceOver; NVDA is pending.

| # | Experiment | If it fails |
|---|---|---|
| E1 | Three rows of cards and an irregular area, using our engine and LRUD Spatial. Compare chosen target, boxes read and time. Include the [focus point](engine.md#focus-point) cases and the [known formulas](references.md#distance-formulas-for-comparison) | If ours is not measurably better, revisit [ADR-0001](adr/0001-own-engine.md) |
| E2 | 500 and 5,000 elements, in one zone and in many, with an arrow key held down and the CPU slowed 6× | If zones do not keep time within budget, revisit [ADR-0009](adr/0009-live-measurement.md) and consider a cache |
| E3 | The same screen in plain HTML and with a framework, plus an element inside Shadow DOM | If the engine needs changes for any of them, the API is not agnostic |
| E4 | A pass with a screen reader | If focus is not announced properly, revisit [ADR-0002](adr/0002-real-focus.md) |

Slowing down the CPU in the browser is an approximation. It does not replace a slow device, which will be tested later.

## Testing with an existing component kit

**Done** with matekit, written before this project, and with Radix, written by others. The engine moved through both without changes, and what did not feel right was solved with rules that serve any kit ([ADR-0013](adr/0013-agnostic-library.md)). It was left for the end of phase 2 so that no kit shaped the API.

## Ideas to play with

Small demos after v0.1. None is a commitment, and each one tests something in the engine:

| Idea | What it tests |
|---|---|
| **Focus as a character:** a little light that jumps between elements, with inertia and weight | That the look of focus is up to the app |
| **Positional sound:** each move is heard to the left, right, above or below | The `dir` value in `focus-change` |
| **A maze made of interface:** you advance by moving focus through buttons and menus | Custom scoring and nested zones |
| **Phone as a remote:** scan a QR code and navigate the screen with gestures | That a new adapter does not touch the engine |
| **Piano or drum machine played with a remote** | Latency and key repetition |

## Risks

| Risk | Mitigation |
|---|---|
| Agnostic engines already exist | Stand out on measurable performance, real focus, Shadow DOM and reversible movement; check it in E1 |
| A very large zone is slow on a weak device | Recommend splitting it into zones; add a cache only if a real device needs it |
| Browsers implement spatial navigation natively | Stay close to the [W3C model](references.md) so the engine can step aside or build on it |
| The engine ends up knowing about devices or kits | The three [independence rules](vision.md#what-agnostic-means) |
| We drift away from the standard | The [deviation list](references.md#deviations-from-the-standard), reviewed before each release |
| Scope grows again | Nothing enters v0.1 without changing [ADR-0006](adr/0006-v01-scope.md) |
