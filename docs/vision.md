[← Index](../README.md)

# Vision and scope

## Goal

An open, agnostic and fast **spatial navigation engine for the web**. It makes *focus-first* interfaces easier to build: TV first, then any device where focus is the primary input. There are no deadlines, and there is room to try fun and unusual things.

## Principles

1. **The engine is the product.** Components, tokens and adapters are optional layers that may come later.
2. **Truly agnostic.** See [the three independences](#what-agnostic-means).
3. **Fast, and provably so.** Every performance claim has a measurement behind it.
4. **Accessible by design.** If it works with arrow keys, it must also work with a screen reader.
5. **Aligned with the standard.** We follow CSS Spatial Navigation and document every deviation ([ADR-0008](adr/0008-w3c-reference.md)).
6. **Predictable.** Focus goes where people expect, and the reason can be explained.

## Out of scope for v0.1

Components, tokens, framework wrappers, vendor code, glasses, pointer, gamepad, gestures, layers and "back" ([ADR-0006](adr/0006-v01-scope.md)). Routing and app state will never be part of the engine.

## What agnostic means

| Independent of | Rule | How we check it |
|---|---|---|
| **Framework** | The engine only uses DOM APIs | The same demo runs in plain HTML, with a framework and with Web Components, without touching the engine |
| **Device** | The engine receives directions and never asks "is this a TV?". Device details live in adapters | Adding a device does not change the engine |
| **Components** | The engine works with any focusable element and imposes no styles or markup | A third-party kit works without changing the engine |

If something only makes sense for one device, framework or kit, it does not belong in the engine.

## What sets it apart

Framework-agnostic engines already exist (checked on 2026-12-26, see [research](research.md)):

| Engine | Agnostic | Size (min + gzip) | Real DOM focus | Shadow DOM in its code |
|---|---|---|---|---|
| `@noriginmedia/norigin-spatial-navigation-core` 4.2.1 | Yes, since March 2026 | 17.3 KB | Optional, off by default | No trace |
| `@bbc/tv-lrud-spatial` 0.0.18 | Yes | 2.5 KB | Returns the element; the app focuses it | No trace |

Being agnostic is therefore not enough. We aim to stand out through:

1. **Measurable performance:** each move measures only the zones involved, not the whole page ([engine](engine.md#performance)).
2. **Real DOM focus** by default, with accessibility as a requirement.
3. **Support for Shadow DOM.**
4. **Reversible movement:** going up and back down returns you to where you were, which neither the draft's formula alone nor Chrome's recommended rule achieved in our simulation ([focus point](engine.md#focus-point)).

The prototype must prove this against LRUD Spatial before v0.1 is built.

## Keeping it a good foundation

- **Extensible without forks:** scoring and key maps can be replaced.
- **Declared stability** for each API: `experimental`, `stable` or `deprecated`.
- **Open process:** written discussion of API changes, a changelog and a contribution guide.
