[← Index](../../README.md)

# Decision log

An ADR (Architecture Decision Record) captures a decision that is expensive to reverse: what was decided, why, and what would change it.

| No. | Decision | Status |
|---|---|---|
| [0001](0001-own-engine.md) | Build our own engine | accepted |
| [0002](0002-real-focus.md) | Move real DOM focus, not a virtual one | proposed |
| [0003](0003-baseline.md) | Baseline per device | deferred |
| [0004](0004-back.md) | "Back" with two sources: key and history | deferred |
| [0005](0005-web-components.md) | Components built with Lit | deferred |
| [0006](0006-v01-scope.md) | v0.1 is the spatial engine and a standard keyboard | accepted |
| [0007](0007-single-package.md) | Start with a single package and several entry points | proposed |
| [0008](0008-w3c-reference.md) | CSS Spatial Navigation is our main reference | accepted |
| [0009](0009-live-measurement.md) | Measure live and per zone, without a cache | accepted |
| [0010](0010-boxes.md) | Items and zones are both boxes, and zones are declared | accepted |
| [0011](0011-cards-contain-elements.md) | A card contains elements, and is never a field | accepted |
| [0012](0012-enter-uses-fields.md) | Arrows navigate over fields, and Enter starts using them | accepted |
| [0013](0013-agnostic-library.md) | focus-first is an agnostic library, and components do not depend on it | accepted |

**Statuses:** `proposed` or `deferred` → `accepted` → `superseded by ADR-n`. An accepted decision is not rewritten: if it changes, a new one supersedes it.
