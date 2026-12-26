[← Index](../README.md)

# Architecture

v0.1 is **a single package with three entry points** ([ADR-0007](adr/0007-single-package.md)):

```
src/
  index.ts       Spatial navigation engine. Imports nothing
  keyboard.ts    Standard keyboard → move(). Only imports engine types
  dev.ts         Warns about elements that arrow keys cannot reach. Not for production
tests/           Geometry cases and performance budgets
demo/            Plain HTML test page
```

**Dependency rule:** anything may depend on the engine; the engine depends on nothing.

## Compatibility

The engine avoids recent APIs to keep its options open. It compiles to a conservative target (Chromium 68 as a reference) and does not rely on `:focus-visible`, `inert`, `content-visibility` or similar. It contains no vendor code. Specific devices will be chosen later ([ADR-0003](adr/0003-baseline.md)).

## Tooling for v0.1

| Area | Choice | Why |
|---|---|---|
| Language | **TypeScript** (strict) | The engine's API is the product, and its types document it |
| Engine | **Plain TypeScript, no dependencies** | Portable to any framework, and as light as possible |
| Build | **Vite (library mode)** | ES modules and types, with a conservative target |
| Tests | **Vitest** and **Playwright** | Fast unit tests, and real focus in browsers |
| Accessibility | **axe-core** (in Playwright) | Catches accessibility regressions in CI |
| Versioning | **Changesets** | Changelog and semantic versioning |
| CI | **GitHub Actions** | Tests, size limit and performance budgets. Publishing to npm stays manual |
