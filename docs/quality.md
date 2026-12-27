[← Index](../README.md)

# Quality

Performance targets are in the [engine budgets](engine.md#budgets).

## Accessibility

- **Real focus** with roving tabindex: only one element per zone is reachable with `Tab` ([ADR-0002](adr/0002-real-focus.md)).
- **Screen readers:** in browse mode, readers such as NVDA and JAWS keep the arrow keys for themselves and the page never receives them. Correct roles make them switch modes. This must be tested, not assumed.
- **Roles belong to the app.** The engine does not add ARIA roles. The guides will point to the [ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/).
- **What cannot be used is skipped:** hidden, disabled and `inert` elements, and what is under `aria-hidden="true"`, which is how dialogs that are not native hide the rest. The inside of a closed `<dialog>` is left untouched, because Firefox opens it on the first element that `Tab` reaches. While a native modal dialog is open, arrows stay inside it. This needs `:modal`, available since Chrome 105; before that, `inert` can be set on the rest of the page.
- **Which elements arrows reach:** links, buttons, form fields, `<summary>` and anything with `tabindex="0"`. Others that `Tab` reaches, such as an `<iframe>`, `<audio controls>` or an editable area, need `tabindex="0"` to be reached with arrows.
- **An element that no arrow reaches is not reached with `Tab` either,** unless it is the stop of its zone. Check screens with `warnUnreachable()`.

### What is checked automatically

- axe-core finds no violations on a test page before the engine starts, afterwards or while moving, nor in any mode of the demo.
- Roles and names in the accessibility tree do not change when the engine starts.
- After every arrow, the focused node of the accessibility tree is the element we moved to, also inside a shadow root.
- `Tab` and `Shift+Tab` always get out, even from a zone that blocks every arrow.

**None of this replaces a person with a screen reader.** The accessibility tree is what the browser tells the reader, not what the reader says. With VoiceOver, moving through the cards of the demo with the arrow keys reads each one, for example "Crab, button" (checked by hand on 2026-12-26). NVDA is pending.

## Testing

| Level | Tool | Covers |
|---|---|---|
| Rule | Vitest | Every arrow from every position in [lab](../lab/README.md) screens leads exactly where it does in the prototype, whose rule was measured and approved. `SCREENS=400 npm test` tries more |
| Reachability | Vitest | Every element of ordinary screens can be reached; with the cone, also in the hardest ones |
| Geometry | Playwright | Fixed boxes with an agreed target, including returning to the origin |
| Real focus | Playwright | Keyboard journeys, scrolling, removed elements and Shadow DOM |
| Fields and cards | Playwright | Arrows cross every kind of field without changing it, and cards never behave like a field |
| Component libraries | Playwright | Screens made with matekit and Radix: every element is reached, passing over them opens nothing, and menus, lists and dialogs keep working |
| Accessibility | Playwright and axe-core | [See above](#what-is-checked-automatically) |
| Performance | Playwright | Number of boxes read per key press. Time is measured by hand, because it varies too much in CI |
| Size | `npm run size` | Size budget |

`npm run check` runs everything. Browser tests run in Chrome, Firefox and WebKit, the engine of Safari. The first time, `npx playwright install firefox webkit` downloads the last two.

Two things belong to Safari and not to the engine: it selects the whole text when a field gets focus, and on a Mac `Tab` skips buttons and links unless the user turns that on.

`root.move()` makes tests deterministic, because they do not depend on a keyboard.

**What these tools do not cover:** they run on current browsers. A green CI run does not prove the engine works on an old one or on a slow device.
