# focus-first

*Spatial navigation engine for the web.*

Move focus with arrow keys: you are on an element, you press a direction, and focus lands where you expect. Built for TV first, and useful in any interface where focus is the primary input.

- **Agnostic:** knows nothing about frameworks, devices or component kits.
- **Fast:** each key press measures only the elements involved, not the whole page.
- **Accessible:** moves real DOM focus.

**Status: prototype.** There is no library yet, only a [throwaway prototype](prototype/README.md) that you can open in a browser and a [lab](lab/README.md) that tests it on thousands of generated screens.

## Documentation

| Document | Contents |
|---|---|
| [Vision](docs/vision.md) | Goal, principles and what "agnostic" means |
| [Engine](docs/engine.md) | Algorithm, performance and API draft. **The core document** |
| [Input](docs/input.md) | How a keyboard or any other device plugs in |
| [Roadmap](docs/roadmap.md) | Prototype, phases and playful experiments |
| [Decisions](docs/adr/README.md) | What was decided and why. **Read before changing architecture or scope** |
| [Open questions](docs/open-questions.md) | What is still undecided |
| [Architecture](docs/architecture.md) | Package layout, compatibility and tooling |
| [Quality](docs/quality.md) | Accessibility and testing |
| [Research](docs/research.md) | What has been verified, and what has not |
| [Standards and prior art](docs/references.md) | W3C, Chrome, Android, Windows and tvOS: what we take from each |
| [Platform notes](docs/platforms.md) | Deferred research on specific devices |

## License

[MIT](LICENSE)
