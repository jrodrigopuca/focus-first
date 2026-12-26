[← Index](../README.md)

# Quality

Performance targets are in the [engine budgets](engine.md#budgets).

## Accessibility

- **Real focus** with roving tabindex: only one element per zone is reachable with `Tab` ([ADR-0002](adr/0002-real-focus.md)).
- **Screen readers:** in browse mode, readers such as NVDA and JAWS keep the arrow keys for themselves and the page never receives them. Correct roles make them switch modes. This must be tested, not assumed.
- **Roles belong to the app.** The engine does not add ARIA roles. The guides will point to the [ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/).
- **Automated checks** with axe-core, plus manual passes with VoiceOver and NVDA.

## Testing

| Level | Tool | Covers |
|---|---|---|
| Geometry | Vitest | Fixed boxes with an agreed target, including returning to the origin |
| Reachability | Playwright | Random screens from the [lab](../lab/README.md): every element can be reached, and the average number of steps does not grow |
| Real focus | Playwright | Keyboard journeys, scrolling, removed elements and Shadow DOM |
| Performance | Playwright | Number of boxes read and time per key press |
| Size | `size-limit` | Size budget |

`root.move()` makes tests deterministic, because they do not depend on a keyboard.

**What these tools do not cover:** they run on current browsers. A green CI run does not prove the engine works on an old one or on a slow device.
