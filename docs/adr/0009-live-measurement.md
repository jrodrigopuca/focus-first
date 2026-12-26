[← Decisions](README.md)

# ADR-0009: Measure live and per zone, without a cache

- **Status:** accepted (2026-12-26)
- **Drivers:** Reading 500 boxes takes about 1 ms in Chrome on an Apple M1, and 5,000 take 5.5 ms (15 ms with the CPU slowed 6×). Chrome's guide advises against caching, because layout changes for many reasons. CSS transforms move elements without any notification.
- **Decision:** On each key press, measure only the candidates in the zones being searched. Do not store boxes between key presses, except the last one of the active element.
- **Accepted cost:** Thousands of elements in a single zone will be slow on weak devices. The answer is to split them into zones.
- **Revisit if:** On a real device, a zone of up to 500 elements exceeds the budget.

## Options

| Option | For | Against |
|---|---|---|
| **Live, per zone** (chosen) | Always correct, less code, smaller API | Cost grows with zone size |
| Cache with invalidation | Almost free per key press | Focus can go to the wrong place when the cache is stale; needs observers and a manual `invalidate()` |
| Live, whole page | The simplest | About a full frame with 5,000 elements on a slowed CPU |
