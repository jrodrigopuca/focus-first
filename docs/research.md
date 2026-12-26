[← Index](../README.md)

# Research

Date: **2026-12-26**. This page separates what was verified from what is still an assumption.

## Findings that shaped the design

| Finding | Consequence |
|---|---|
| Agnostic engines already exist: Norigin core (March 2026) and LRUD Spatial | [What sets it apart](vision.md#what-sets-it-apart) |
| Reading positions is cheap for hundreds of elements and expensive for thousands | Measure fewer elements, live, instead of caching ([ADR-0009](adr/0009-live-measurement.md)) |
| Going up and back down can land on a different element | [Focus point](engine.md#focus-point) |
| CSS Spatial Navigation is still being edited, and `focusgroup` leaves spatial movement to it | Stay close to its model ([ADR-0008](adr/0008-w3c-reference.md)) |
| "Back" is a key on some platforms and browser history on others | Left out of v0.1 ([ADR-0004](adr/0004-back.md)) |

## Corrections

- **Layout reads.** We first assumed they were the main cost and planned a cache that avoided them. That was never measured in a browser. Chrome's guide advises the opposite, and our own measurement supports it for normal sizes.
- **CSS Spatial Navigation.** We first described it as inactive because the published version is from 2019. Its working draft is current.

## How it was checked

| Fact | Method |
|---|---|
| Versions, licenses and names | npm registry |
| Archived repositories (`bbc/lrud`, `WICG/spatial-navigation`) | GitHub API |
| Sizes (17,272 and 2,520 bytes) | Whole package bundled with esbuild, minified and gzipped. Importing only part of it may be smaller |
| No Shadow DOM code in existing engines | Search for `shadowRoot` and `composedPath` in the published packages. It shows no explicit support, not that they fail |
| Cost of reading and scoring | Synthetic page in headless Chrome 159 on an Apple M1, median of 41 runs, with and without 6× CPU throttling. A real page has more complex styles |
| Focus point | Simulation with four boxes, inspired by an example in WICD, comparing the draft's formula, Chrome's rule and ours |
| Browser features | `@mdn/browser-compat-data` |
| Standards and native platforms | Specifications, Chrome's guide and Android source read directly. Windows and tvOS through search summaries of their documentation; see [references](references.md) |
| Devices | Official documentation, linked below |

## Not verified

- Nothing has been run on a TV, an emulator or glasses.
- Reading and scoring times on a genuinely slow device.
- Whether current HbbTV (the European standard for TV apps) still requires the CSS `nav-*` properties.
- Custom Elements and Shadow DOM support on Tizen.

## Sources

- Specifications: [WICD Core 1.0](https://www.w3.org/TR/WICD/#focus-handling) · [CSS Spatial Navigation](https://drafts.csswg.org/css-spatial-nav-1/) · [ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/)
- Engines: [LRUD Spatial](https://github.com/bbc/lrud-spatial) · [Norigin Spatial Navigation](https://github.com/NoriginMedia/Norigin-Spatial-Navigation)
- Samsung: [web engine](https://developer.samsung.com/smarttv/develop/specifications/web-engine-specifications.html) · [remote control](https://developer.samsung.com/smarttv/develop/guides/user-interaction/remote-control.html)
- LG: [web engine](https://webostv.developer.lge.com/develop/specifications/web-api-and-web-engine) · [Magic Remote](https://webostv.developer.lge.com/develop/guides/magic-remote) · [Back button](https://webostv.developer.lge.com/develop/guides/back-button) · [cursor visibility](https://webostv.developer.lge.com/develop/guides/system-ui-visibility)
- Meta: [web apps for display glasses](https://wearables.developer.meta.com/docs/develop/webapps/build/)
