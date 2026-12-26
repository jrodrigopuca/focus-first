[← Decisions](README.md)

# ADR-0008: CSS Spatial Navigation is our main reference

- **Status:** accepted (2026-12-26)
- **Drivers:** [CSS Spatial Navigation](https://drafts.csswg.org/css-spatial-nav-1/) is the only active web specification for this problem, last edited on 23 December 2026. Following it gives us tested ideas, shared vocabulary and an easier path if browsers implement it.
- **Decision:** When a behavior is covered by the draft, we follow it. We do not implement its CSS properties or its global JavaScript API.
- **Accepted cost:** The draft is not a finished standard and may change, so we have to review it.
- **Revisit if:** The draft is abandoned, or a browser starts implementing it.

## The rule

1. **Default to the draft.** Behavior, event names and terms come from it.
2. **Every deviation is written down** in the [deviation list](../references.md#deviations-from-the-standard), with a reason and a way to check it. If there is no reason, we follow the draft.
3. **Additions are optional.** Anything the draft does not cover is off by default, unless it is on the deviation list.
4. **Other sources fill gaps.** `focusgroup`, WICD, Chrome's guide and native platforms are consulted only when the draft is silent or a test shows a problem.
5. **Review the draft before each release** and record the date of the version used. Current: 23 December 2026.

## Options

| Option | For | Against |
|---|---|---|
| **Follow it, with documented deviations** (chosen) | Shared model, with freedom where tests justify it | The list needs upkeep |
| Implement it in full, as a polyfill | Closest to a possible standard | It is still changing, and covers more than we need |
| Use it only as inspiration | Full freedom | We drift away and repeat mistakes already solved |
