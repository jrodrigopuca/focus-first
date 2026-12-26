[← Decisions](README.md)

# ADR-0002: Move real DOM focus, not a virtual one

- **Status:** proposed
- **Drivers:** Accessibility is a project principle, and screen readers follow DOM focus.
- **Decision:** The engine calls `element.focus({ preventScroll: true })`, handles scrolling itself and uses roving tabindex.
- **Accepted cost:** An element must exist in the DOM to receive focus. With virtualization, the app renders it first.
- **Revisit if:** `focus()` takes most of the budget in E2, or E4 shows that screen readers do not announce it properly.

## Options

| Option | For | Against |
|---|---|---|
| **Real focus** (recommended) | Screen readers and forms work natively | The element must be in the DOM |
| Virtual focus | Easy virtualization and full control | Accessibility must be rebuilt by hand |
| `aria-activedescendant` | Accessible and works with virtualized containers | Does not cross Shadow DOM boundaries well |
