[← Decisions](README.md)

# ADR-0010: Items and zones are both boxes, and zones are declared

- **Status:** accepted (2026-12-26)
- **Drivers:** From outside, the engine already measured a zone as a single box, but only items could be used that way. Zones cut the boxes read per key press from 23–68 to 9–19, so it matters that developers choose them well.
- **Decision:** `Item` and `Zone` share one base, `Box`. Zones are declared by the developer. `suggestZones()`, in `focus-first/dev`, proposes them from the containers of the page.
- **Accepted cost:** 0.4 KB more in the engine. Someone who neither declares zones nor uses the assistant has slow moves with thousands of elements.
- **Revisit if:** Developers often ignore or reject the suggestions.

## Options

| Option | For | Against |
|---|---|---|
| **Declared, with an assistant** (chosen) | Predictable; costs nothing in production | One more function, for development |
| Declared, without help | The least code | One has to know which containers to choose |
| Deduced by the engine from distances | Nothing to configure | Measures the whole page, against [ADR-0009](0009-live-measurement.md), and often does not match what was intended |

## What was measured

- On 1,200 [lab](../../lab/README.md) screens whose containers match their zones, the assistant found all of them and every element could still be reached. Real pages are messier.
- A zone much larger than its content does no harm, so there is no warning about it.
- Zones that overlap slightly do no harm either. In irregular panels, when they covered the elements of others, the elements skipped by arrows went from 71 to 1,468 in 200 screens.
