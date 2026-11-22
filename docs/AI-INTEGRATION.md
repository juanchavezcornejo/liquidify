# AI integration acceptance

## Architecture and compatibility

The four runtime packages publish metadata.json generated from built declarations and exported artifacts. Metadata schema 2 includes artifact fingerprints, package dependencies, API contracts, specification intent, examples, and guidance. The MCP package consumes data without importing runtime UI code. The website consumes the same artifacts and owns editorial overlays.

The query result contract is schemaVersion/provenance/data. Existing tool names and arguments remain supported; clients parsing former unwrapped website results must migrate. The catalog resource now lists provenance and retrievable document/example IDs rather than dumping all contracts. List/search defaults to 10 and caps at 50.

Supported runtime: Node 22+. SDK: official v2.4.0. Protocol targets: 2026-07-28 and SDK-supported legacy 2025 revisions. Automated SDK checks are distinct from actual Codex and Claude Code release evaluations. No hosted deployment or npm publication is implied by local acceptance.

## Compatibility matrix

| Surface | Version tested | Evidence |
| --- | --- | --- |
| Runtime packages | 0.0.0, schema 2 | Content fingerprints identify the exact artifacts |
| MCP SDK | 2.4.0 | Real SDK clients over stdio and HTTP |
| Protocol | 2025-06-18, 2026-07-28 | Discovery, retrieval, invalid input and version checks |
| Node.js | 22.23.5 and 26.0.0 | Node 22 is the CI baseline and minimum major version |
| Package managers | npm 11.12.1, pnpm 9.15.9 | Isolated tarball installation and browser compilation |
| Codex CLI | 0.167.0, gpt-6.1-sol | Recorded composition and negative-control evaluations |
| Claude Code | 2.1.252 | Evaluation deferred by the user; release remains blocked |

The release evidence must name the exact artifact fingerprints and retain failures and reruns. Passing packaged examples does not establish accessibility for every component variant. In particular, the example review found default accent text and small secondary section titles require contrast checks; the accepted examples use supported explicit variants and semantic headers.

## Required checks

Build the complete dependency graph, run check:ai, test coverage, check:ai:packed, check:ai:audit, and the existing library gates. Packed acceptance installs real tarballs with npm and pnpm, compiles every packaged example, and exercises both CLI modes using SDK clients. Rebuild and run metadata --check to detect stale artifacts. Keep high/critical audit exceptions reviewed, justified, and expiring.

The website must synchronize vendor artifacts through its script, regenerate the catalog and existing previews, then pass adapter parity, documentation research, translations, styling, type checking, production build, and its existing browser matrix. Preserve unrelated work and generated-file ownership.

## Release evaluation matrix

Before release, record separate real Codex and Claude Code runs for discovery, native form composition, radio picker, dialog focus/dismissal, NavigationSplitView responsive composition, and theme/token use. Include nonexistent-API and unrelated-task skill-trigger controls. Record client/model versions, prompt, package fingerprints, full trace locations, generated artifacts, compiler/build results, browser/keyboard/accessibility results, and all reruns. Require every scenario to pass; missing client access blocks release acceptance rather than being reported as success.

Use isolated consumer directories and the packaged builder skill. The model must retrieve contracts before selecting props. Verify actual results, not merely an agent's final statement. This matrix is release-time, not a paid-model requirement for every PR.

## Release checklist

- All required deterministic checks pass against the final artifacts.
- Both real clients pass every scenario with preserved evidence.
- Website contracts match the same fingerprints.
- Compatibility notes identify tested client versions and remaining limitations.
- Publish/deploy only through a separately authorized release action; never relabel experimental UI components as stable based on tooling readiness.

Run `pnpm check:ai:release /absolute/path/release-evidence.json` before any separately authorized release. Missing evidence fails closed. Schema 1 requires both clients, exact current fingerprints, all eight scenario IDs from `scripts/ci/ai-release-evidence.mjs`, client/model versions, timestamps, prompts, rerun records, hash-verified traces, and passed observable checks. UI scenarios require compilation, browser, keyboard, accessibility, imports, and styling; the discovery and negative scenarios require behavior results. A blocked Claude run cannot satisfy this gate.
