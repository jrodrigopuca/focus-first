# focus-first

*Spatial navigation engine for the web.*

Move focus with arrow keys: you are on an element, you press a direction, and focus lands where you expect. Built for TV first, and useful in any interface where focus is the primary input.

- **Agnostic:** knows nothing about frameworks, devices or component kits.
- **Fast:** each key press measures only the elements involved, not the whole page.
- **Accessible:** moves real DOM focus.

**Status: experimental.** The engine works and is tested in Chrome, Firefox and WebKit (the engine of Safari), but not yet on a TV. The API may still change: see the [changelog](CHANGELOG.md).

```bash
npm install focus-first
```

```js
import { createFocusRoot } from 'focus-first';
import { keyboard } from 'focus-first/keyboard';

const root = createFocusRoot(document.body);
root.zone(document.querySelector('.row'), { remember: true });
keyboard(root);
```

4.3 KB compressed, plus 1 KB for the keyboard. No dependencies.

While developing, `focus-first/dev` points out elements that no arrow reaches and suggests zones:

```js
import { suggestZones, warnUnreachable } from 'focus-first/dev';

warnUnreachable(root);
suggestZones(root);
```

## Try it

In a copy of this repository, after `npm install`:

| Command | What it opens |
|---|---|
| `npm run dev` | The demo, on this computer |
| `npm run tv` | A test page for a TV on the same network. Type the `Network` address in its browser. If arrows move a pointer there, the page has to be opened as an installed app |

The rule was chosen with a [prototype](prototype/README.md) and a [lab](lab/README.md) that follows every arrow on thousands of generated screens.

## Documentation

| Document | Contents |
|---|---|
| [Vision](docs/vision.md) | Goal, principles and what "agnostic" means |
| [Engine](docs/engine.md) | Algorithm, performance and API. **The core document** |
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
