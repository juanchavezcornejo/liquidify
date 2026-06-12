# ADR-0015 — Pure npm distribution (`@liquidify/react`)

- **Status:** Accepted
- **Date:** 2026-06-12
- **Supersedes:** bible §20 (distribution framing). Relates to ADR-0013 (provider surface).
- **Relates to:** [LQ-511] · §24 D5

## Context

Era one's §20 left distribution unstated beyond "private until launch" and framed Web
Components / framework adapters as deferred peers. §24 commits the library to adoption at
MUI / shadcn / Radix scale, which forces a concrete distribution contract: how consumers
install, how the bundle tree-shakes, and how RSC/SSR survives.

## Decision

**Distribution is pure npm: install `@liquidify/react`, import components.** No CDN bundle,
no copy-in source model, no framework-adapter packages at v1.

- The monorepo ships four packages — `@liquidify/tokens`, `@liquidify/glass`,
  `@liquidify/motion`, `@liquidify/react` (§24.12). React is a thin binding over a
  framework-neutral engine.
- Each `package.json` carries an `exports` map, `sideEffects: false`, and a `types` entry;
  strict tree-shaking with per-component bundle budgets; `"use client"` preserved through
  the build (tsup/rollup); types + source maps shipped.
- **RSC/SSR:** the CSS/SVG static floor renders on the server; the JS enhancements
  (filter-host election, motion, corner-radius measurement) hydrate with no mismatch.
  CSS-variable theming — no runtime CSS-in-JS — keeps it RSC-safe.
- Breaking changes ship a codemod; versioning is semver.

Enforced by `package_export_map` (pre-push) and `use_client_preserved` (pre-commit),
§24.14 P1.

## Consequences

- One install path; the npm package page is the front door, so the per-package README (§07)
  and the docs site are load-bearing for adoption.
- Framework bindings (Vue/Svelte/Solid) and Web Components remain *possible* but unbuilt
  (§24.1 / §24.12), contingent on the engine never leaking React specifics into
  `@liquidify/glass`.

## Rejected alternatives

- **shadcn-style copy-in.** No central updates; enterprises lose the codemod/upgrade path
  that is part of the adoption bet (§24.1).
- **Framework-adapter packages at v1.** Multiplies maintenance surface before the React
  story is proven; the §20 re-open trigger is unmet.
