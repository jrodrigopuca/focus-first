[← Index](../README.md)

# Input

The engine does not listen to any device; it only offers `move(direction)`. An **adapter** is a small function that turns something (a key, a gesture, a message) into that call.

## v0.1: standard keyboard

| Key | Effect |
|---|---|
| `ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight` | `move()` |
| `Enter` | On a field, starts or finishes using it. Changes checkboxes and radio buttons. Elsewhere, left alone |
| `Escape` | Finishes using a field. Elsewhere, left alone |
| `Tab` | Left alone |

Rules:

- If `move()` moves focus, the arrow key's native behavior is canceled. Otherwise it goes through.
- Nothing happens if other code already canceled the event, during text composition (IME) or with modifier keys.
- A component that handles its own arrows calls `preventDefault()`, and focus does not move. There are [three exceptions](#with-component-libraries).
- Repetition while a key is held is limited to a configurable rate.

### Fields

Arrows navigate over text fields, lists, sliders and the rest without changing them. To change one, start using it ([ADR-0012](adr/0012-enter-uses-fields.md)):

| | Starts | Finishes |
|---|---|---|
| Text of one line, number, date | `Enter`, writing, pasting, a click or `Tab` | `Escape`, or `Enter`, which also sends the form as always |
| Several lines | The same | `Escape` |
| Slider | `Enter` or a click | `Enter` or `Escape` |
| List | `Enter`, which opens it, or a click | Choosing, `Enter` or `Escape` |
| Checkbox, radio button | `Enter` changes it at once, instead of sending the form. The space bar still works | – |

This depends only on the focused element. A card with a field inside navigates normally until focus is in the field ([ADR-0011](adr/0011-cards-contain-elements.md)).

**Show the difference.** Without it, people see a caret and do not know why it does not move:

```js
let field;
keyboard(root, {
  finishKeys: ['Escape'], // add the "back" key of your device
  onUse(next) {
    field?.classList.remove('using');
    next?.classList.add('using');
    field = next;
  },
});
```

```css
input:not(.using), textarea:not(.using) { caret-color: transparent; }
.using { outline: 3px double; }
```

**Not tested on a TV,** where an on-screen keyboard also takes part.

The key map is configurable, so anyone can add keys for their device **without the library knowing about them**.

## With component libraries

Menus, tabs and other components handle some arrows themselves. They go first, except here, where arrows always navigate:

| Where | Why |
|---|---|
| Fields, including `role="slider"` | `Enter` starts using them |
| Closed buttons with `aria-haspopup` or `role="combobox"` | Passing over one should not open it. `Enter` does. Once open, the arrows are for the menu or list |
| Elements declared with `root.item()` | To enter and leave a group in any direction |

**Declare the members of groups with a single `Tab` stop,** such as tabs, chips or toolbars. All but one have `tabindex="-1"`, so the engine cannot tell them from elements that should not be reached:

```js
tabList.querySelectorAll('[role="tab"]').forEach((tab) => root.item(tab));
```

Elements added later have to be declared too. If tabs open as soon as they get focus, passing over them changes the panel. Many libraries can turn that off.

To keep an arrow for yourself in one of the three exceptions, listen on `window` with `{ capture: true }` and call `preventDefault()`.

This is tested with matekit and Radix, in `tests/kits/` ([ADR-0013](adr/0013-agnostic-library.md)).

## Later

Gamepad, pointer, gestures and "back" will be separate adapters or modules. See the [platform notes](platforms.md).
