[← Decisions](README.md)

# ADR-0003: Baseline per device

- **Status:** deferred: no devices are chosen for now
- **Drivers:** 2020 TVs run Chromium 68 and 69; 2021 TVs run 76 and 79; `::part` arrived in 73.
- **Decision:** None yet. Meanwhile, the engine compiles to a conservative target. The likely split is Chromium 68 for the engine and 76 for future components.
- **Accepted cost:** CSS and APIs stay conservative without a confirmed need.
- **Revisit if:** Work starts on a specific device or on components.
