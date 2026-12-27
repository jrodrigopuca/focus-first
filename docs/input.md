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
- A component that handles its own arrows calls `preventDefault()`, and focus does not move. Elements with `role="slider"` are always left alone.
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

## Later

Gamepad, pointer, gestures and "back" will be separate adapters or modules. See the [platform notes](platforms.md).
