[← Index](../README.md)

# Platform notes (deferred)

> **None of this belongs in the engine or in v0.1.** It is research kept for when adapters are written. Checked against official documentation on 2026-12-26; nothing has been run on a device.

## Keys

| Platform | Arrows | OK | Back | Notes |
|---|---|---|---|---|
| Browser | `Arrow*` | `Enter` | `Escape` | |
| Samsung (Tizen) | 37–40 | 13 | 10009 | Arrows, Enter and Back need no registration. Color, media, channel and volume keys do |
| LG (webOS) | 37–40 | 13 | 461 | Back goes through browser history unless disabled |
| Meta Ray-Ban Display | `Arrow*` | `Enter` | History | The system already delivers directional input as keys |

LG's Magic Remote is a pointer. The `cursorStateChange` event reports when it appears or disappears (webOS 2.x and later), and LG requires every app to work in five-way mode too.

## Back

| Platform | How it arrives | If the app does not handle it |
|---|---|---|
| Browser | `keydown` for `Escape` | Nothing |
| Tizen | `keydown` 10009 | The app decides whether to exit |
| webOS, default | `popstate`, if there are history entries | The system shows an exit prompt (6.0 and later) or the launcher (5.0 and earlier) |
| webOS with `disableBackHistoryAPI: true` | `keydown` 461 | The app calls `webOS.platformBack()` |
| Meta | The system calls `history.back()` if there is a previous entry | The system menu is shown |

On Meta, history is limited to **five entries**, including the initial document. See [ADR-0004](adr/0004-back.md).

## Chromium versions

| Year | Samsung (Tizen) | LG (webOS) |
|---|---|---|
| 2020 | 5.5 · M69 | 5.x · 68 |
| 2021 | 6.0 · M76 | 6.x · 79 |
| 2022 | 6.5 · M85 | 22 · 87 |
| 2023 | 7.0 · M94 | 23 · 94 |
| 2024 | 8.0 · M108 | 24 · 108 |
| 2025 | 9.0 · M120 | 25 · 120 |
| 2026 | 10.0 · M130 | 26 · 132 |

First Chrome version that supports each feature, according to MDN compatibility data:

| Feature | Chrome |
|---|---|
| Custom Elements, Shadow DOM, `delegatesFocus` | 54 / 53 / 53 |
| `ResizeObserver`, `focus({ preventScroll })` | 64 |
| `::part` | 73 |
| `prefers-reduced-motion` | 74 |
| `clamp()` | 79 |
| `?.` and `??` | 80 (can be transpiled) |
| `gap` in flexbox | 84 |
| `content-visibility` | 85 |
| `:focus-visible` | 86 |
| `inset`, `aspect-ratio` | 87 / 88 |
| `inert` | 102 |
| `checkVisibility()`, which some component libraries use | 105 |

**Unresolved:** Samsung's table lists Custom Elements as unsupported from 2022 to 2025. It probably refers to the old v0 API, removed in Chrome 80, but the table contradicts itself and must be checked on a device.
