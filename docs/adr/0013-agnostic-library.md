[← Decisions](README.md)

# ADR-0013: focus-first is an agnostic library, and components do not depend on it

- **Status:** accepted (2026-12-26)
- **Drivers:** A component library by the same author, matekit, could have included the engine as a feature. We walked a screen with 23 of its elements, and a similar one with Radix, which others write. Both could be walked without changing either library. Five problems appeared: three in both kits and two only in Radix. None was specific to matekit.
- **Decision:** `focus-first` stays a separate library without components. A component kit does not depend on it: whoever builds an app installs both. Problems are solved with what the web already offers (ARIA roles and states, `tabindex`), never with the name of a kit.
- **Accepted cost:** Two projects to maintain. The app has to declare the members of groups with a single `Tab` stop.
- **Revisit if:** The engine needs code that only makes sense for one kit.

## Options

| Option | For | Against |
|---|---|---|
| **Separate library** (chosen) | Anyone can use it. Joining them later is cheap | Two versions to keep in step |
| A feature of the component library | One project | Only for its users, and hard to take out later. The same problems would remain in every other kit |

## What the test changed

| Problem | Kits | Rule |
|---|---|---|
| Passing over a list or a menu button opened it | Both | Arrows pass over closed buttons with `aria-haspopup` or `role="combobox"` |
| At the end of a group, focus went back to its start | Both | An element declared with `root.item()` sends its arrows to the engine first |
| Only one member of each group could be entered | Both | Declared elements take part even with `tabindex="-1"` |
| A custom slider kept every arrow | Radix | `role="slider"` is a field, as in [ADR-0012](0012-enter-uses-fields.md) |
| Arrows chose elements behind a dialog that is not native | Radix | What is under `aria-hidden="true"` is skipped |

Everywhere else the component still handles its arrows first. Letting the engine go first everywhere was discarded: in groups that are not declared it would skip members.

Both screens are now part of the tests, in `tests/kits/`.
