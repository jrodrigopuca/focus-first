[← Index](../README.md)

# Input

The engine does not listen to any device; it only offers `move(direction)`. An **adapter** is a small function that turns something (a key, a gesture, a message) into that call.

## v0.1: standard keyboard

| Key | Effect |
|---|---|
| `ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight` | `move()` |
| `Enter`, `Escape`, `Tab` | Left alone: they keep their native behavior |

Rules:

- If `move()` moves focus, the arrow key's native behavior is canceled. Otherwise it goes through.
- Nothing happens if other code already canceled the event, during text composition (IME) or with modifier keys.
- In editable fields, arrow keys belong to the field.
- Repetition while a key is held is limited to a configurable rate.

The key map is configurable, so anyone can add keys for their device **without the library knowing about them**.

## Later

Gamepad, pointer, gestures and "back" will be separate adapters or modules. See the [platform notes](platforms.md).
