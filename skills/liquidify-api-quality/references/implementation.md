# Implementation and verification

Use this workflow only after an implementation request. Recheck the current evidence if the audited files changed. Implement authorized fixes without an additional permission round; leave newly discovered breaking changes as concrete proposals unless their compatibility impact is already authorized.

## Change the responsible layer

- **Component defect:** add a failing contract/runtime regression, then fix the implementation or public declarations. Preserve valid native, polymorphic, controlled/uncontrolled, event, and ref behavior. Update affected examples and explanations to the verified behavior. For an authorized breaking change, enumerate changed accepted usage and migrate known consumers; do not claim unknown downstream consumers are covered.
- **Generated-reference defect:** change the library's metadata extraction or shared type-display generator and its tests. Keep exact callable contracts and semantic evidence for compilation. Add deterministic rejection of the erroneous output through the existing gate, not a second validation system.
- **Authored explanation defect:** edit primary template JSON or its documented example sources. Authors may select properties and add notes, never override generated types, display labels, requirements, defaults, or token values. Do not manually edit generated MDX, package artifacts, or website vendor copies.

The maintained rule source is `docs/component-documentation/api-references.md`; read it before making formatter changes. It covers top-level union normalization and stable deduplication, optional undefined removal, boolean collapse, compiler-resolved callables, and top-level readonly array/tuple display simplification. Preserve required explicit undefined, null, meaningful named types, literal text, and nested syntax. Do not split types with regular expressions, guess callability from names, or globally remove punctuation/modifiers.

Keep internal branch metadata for validation without exposing branch rows/detail payloads. Render each generated alternative inside Code with separators outside; portable Markdown must consume the same values. Preserve conditional requirement accuracy and leave unknown defaults blank. Explain meaningful callback payloads and conditional restrictions in notes/examples because a compact label is not a complete signature.

## Build and verify proportionally

Inspect current package scripts before invoking generators; their flags and formats belong to the repository. Rebuild affected packages and metadata through their normal commands. For changes invalidating example receipts, rerun the documented example validation before building documentation. Never mark prose or retained figures reviewed merely to unblock a build.

Typical documentation verification after a fix:

```sh
pnpm docs:examples --template <slug>
pnpm docs:validate --template <slug>
pnpm docs:build
pnpm docs:check:api <slug>
pnpm docs:check:exports <slug>
```

Shared formatter/extractor changes also require `docs:check:api --all`, `docs:check:exports --all`, relevant metadata/type regression tests, and package-only checks. Existing tests live in `scripts/documentation/api-types.test.mjs`, `documentation.test.mjs`, `template.test.mjs`, and `check-exports.test.mjs`; inspect them to select meaningful coverage. Add tests there for new generation defects rather than copying their logic into skill scripts.

Verify positive and negative compilation cases against actual callable contracts. Include native/anchor/asChild combinations for Button and single-line/multiline contracts for TextField when shared extraction changes could affect them. A prettier label must not broaden accepted usage. Run component runtime tests and package typechecks when implementation changes; validate historical readers if bundle generation changes.

Synchronize the website using its current `sync:vendor`, package installation, and relevant sync commands; use `sync:component-template`, `sync:component-documentation`, and catalog/page generation as required by the changed artifacts. Follow current repository dependency/build order. Run consumer validation, website typecheck, and the normal production build. Report any pre-existing failure separately; a direct build that bypasses a failing prebuild gate is not a passing full build command.

For rendered changes, inspect the affected official or preview route from current registration. Verify Code boundaries, page/Markdown agreement, defaults/required markers, horizontal table overflow, and enlarged text. Use Chromium and WebKit in light/dark themes at mobile, narrow desktop, and desktop widths; run relevant interaction checks if behavior changed. Preserve existing appearance, example controls, figure bytes, and unrelated content. Verify the server and HTTP response before returning a local link.

## Handoff

Report before/after code or API-label examples, files/layers changed, compatibility impact, exact checks and results, and remaining diagnostics. Distinguish compiler guarantees from readability rules and editorial judgment. Pending or stale review evidence remains pending; do not fabricate receipts, automatically register a route, or bump/publish packages.
