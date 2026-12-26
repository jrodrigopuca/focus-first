[← Decisions](README.md)

# ADR-0007: Start with a single package and several entry points

- **Status:** proposed
- **Drivers:** One maintainer; v0.1 only has the engine and the keyboard; a package without a scope does not need an npm organization.
- **Decision:** Publish one package, `focus-first`, with separate entry points: `focus-first` (engine), `focus-first/keyboard` and `focus-first/dev` (development warnings).
- **Accepted cost:** All entry points share a version.
- **Revisit if:** A part needs its own dependencies or a different release pace.

## Options

| Option | For | Against |
|---|---|---|
| **One package, several entry points** (recommended) | One install, one version, one release | Shared version |
| Monorepo with a scope | Independent versions | More maintenance before there are users |
