[← Decisions](README.md)

# ADR-0012: Arrows navigate over fields, and Enter starts using them

- **Status:** accepted (2026-12-26)
- **Drivers:** A remote control has no `Tab`. Fields kept their arrows, so whoever reached a text field, a list or a slider with a remote could not leave. Both candidate rules were compared by hand in `prototype/cards.html`.
- **Decision:** In the keyboard adapter, arrows navigate over a field as over anything else. `Enter` starts using it, and then the arrows are for the field until `Enter` or a finish key (`Escape` by default). Writing, a click, or `Tab` in text fields start using it at once.
- **Accepted cost:** One more key press to change a list or a slider. The app has to show when a field is in use, with `onUse`. It deviates from the W3C draft (D12), which moves the caret first.
- **Revisit if:** People do not discover `Enter`, or on-screen keyboards of real TVs do not work with it.

## Options

| Option | For | Against |
|---|---|---|
| **Navigate until Enter** (chosen) | One rule for every field; passing over them changes nothing | One more key press; two states to show |
| Leave at the edge of the text | Follows the draft; editing is direct | Does not work for lists and sliders. By hand, one gets stuck in the volume slider and the text field |
| Fields keep their arrows | Nothing to do | A trap without `Tab` |

LG's Sandstone does the same in its text fields, and Windows in sliders. See [what others do](../references.md#arrow-keys-in-form-fields).
