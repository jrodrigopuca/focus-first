[← Index](../README.md)

# Open questions

When one is resolved, record the answer here and update the affected document or ADR.

## Answered (2026-12-26)

| Id | Question | Answer |
|---|---|---|
| P-01 | Goal | An open, agnostic library that makes development easier; TV first, other devices later |
| P-02 | Which TV to test on | Later. No vendor-specific logic for now |
| P-03 | Schedule | No deadlines |
| P-04 | v0.1 scope | The spatial navigation engine, optimized ([ADR-0006](adr/0006-v01-scope.md)) |
| P-05 | Name | `focus-first`, because developers will find it more easily |
| P-09 | License | MIT |
| — | How to optimize | Measure live and per zone, without a cache ([ADR-0009](adr/0009-live-measurement.md)) |
| — | Main reference | CSS Spatial Navigation, with every deviation documented ([ADR-0008](adr/0008-w3c-reference.md)) |
| P-10 | Language | API and documentation in English |

**About the name:** `focus-first` was not published on npm on 2026-12-26. npm may reject a name for being too similar to another, which is only known when publishing. People looking for this usually search for "spatial navigation", so those words belong in the package description and keywords.

## Answered by the prototype

Details in the [prototype results](../prototype/README.md).

| Id | Question | Answer |
|---|---|---|
| P-07 | How much better is our engine than LRUD Spatial? | It returns to the origin, and with zones it reads up to 50 times fewer boxes. Without zones there is no speed advantage |
| P-08 | Do the draft's weights give the expected target? | Yes, in all 16 cases, and changing them moves the lab results by about 1 % |
| P-17 | Can some elements be impossible to reach with arrow keys? | Almost never: 1 in 322,114 elements in the [lab](../lab/README.md), against 356 before its improvements. It can also happen with `block`, so a development warning points them out |
| P-18 | What makes a rule good? | Reaching every element in as few moves as possible. Being able to undo a move is not a goal |
| P-19 | Can zones need fewer moves without measuring the whole page? | Yes: left and right leave them for something straight ahead (D9). In irregular panels the obvious arrows work 97.5 % of the time, reading 14 boxes instead of 68 |
| P-21 | In a grid with an incomplete last row, where does "down" go from the last column? | To the last card of the grid |
| P-15 | How do new elements join the single `Tab` stop? | Automatically, without observers: each zone catches up when focus moves in it or enters it |
| P-22 | Who decides the zones? | The developer, one for each group that one sees, with the help of `suggestZones()` ([ADR-0010](adr/0010-boxes.md)) |
| P-16 | Does a screen reader announce focus properly? | Yes with VoiceOver, which reads each card of the demo. NVDA is pending |
| P-23 | How does someone with only arrow keys leave a field? | Arrows navigate over fields, and `Enter` starts using them ([ADR-0012](adr/0012-enter-uses-fields.md)) |
| P-25 | How does someone with only arrows and `Enter` check a checkbox? | `Enter` checks and unchecks it, instead of sending the form. An app can keep `Enter` with `preventDefault()` |
| P-24 | Can a card be a field? | No. A card contains elements, and a field is one of them ([ADR-0011](adr/0011-cards-contain-elements.md)) |
| P-27 | Is this a library, or a feature of a component library? | An agnostic library ([ADR-0013](adr/0013-agnostic-library.md)) |
| P-20 | From the last card of a row, what does "right" do? | Nothing: it is the end of the row (D10) |
| P-11 | Are the performance budgets met? | With zones, yes. With 500 elements in one zone, narrowly missed. Untested on slow devices |

## Still open

| Id | Question | How to answer it |
|---|---|---|
| P-13 | Does the focus point always feel natural? | By hand, in `prototype/index.html`. The first session found an element that was hard to reach, now fixed |
| P-14 | Do we need a simple way to set a target by hand, like `nav-up` or Android's `nextFocusUp`? | No case needed it so far. Decide with real layouts |
| P-26 | Does the rule for fields work with the on-screen keyboard of a TV? | On a real TV, with the page of `npm run tv` opened as an installed app. The browser of the first TV tried moves a pointer, so it is of no use for this |

## Deferred

P-06 (Web Components on TV) and P-12 ("back" on glasses) depend on specific [platforms](platforms.md).
