[← Decisions](README.md)

# ADR-0001: Build our own engine

- **Status:** accepted (2026-12-26). Its performance argument is amended by [ADR-0009](0009-live-measurement.md)
- **Drivers:** The spatial navigation engine is the product, and it must be fast. Two agnostic engines exist (2.5 KB and 17.3 KB), neither with Shadow DOM code. LRUD Spatial relies on `getBoundingClientRect` to find each target.
- **Decision:** Write our own engine, designed to avoid layout reads on each key press. LRUD Spatial and Norigin are used for comparison, not as dependencies.
- **Accepted cost:** More initial work, and competing with projects already used in production.
- **Revisit if:** In E1, our engine is not measurably better than LRUD Spatial.

## Options

| Option | For | Against |
|---|---|---|
| **Own engine** (chosen) | Real focus, Shadow DOM and caching by design | We maintain the hardest part |
| Layer over `@bbc/tv-lrud-spatial` | 2.5 KB, Apache-2.0, maintained, tiny API | Measures on each call |
| Layer over Norigin core | Mature, with memory, boundaries and a visual debugger | Almost three times the size budget; virtual focus by default |
