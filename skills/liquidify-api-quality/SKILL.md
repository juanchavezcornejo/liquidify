---
name: liquidify-api-quality
description: Audit Liquidify React component contracts, implementation quality, and generated API documentation; apply evidence-backed fixes when requested. Use for component API correctness, usability, or unreadable API references. Full documentation authoring belongs to liquidify-component-docs.
---

# Liquidify API quality

Default to **audit first**, without editing files. A bare invocation such as `$liquidify-api-quality button` inspects the exported component and returns concrete findings. A subsequent request to apply findings activates implementation; an explicit implementation request already in the conversation also counts. Do not repeatedly ask for authorization already given. An audit finding is not itself permission to change an API.

Locate the active library and website, preserve their existing work, and read their applicable instructions. Run `pnpm docs:inspect <name-or-slug>` in the library to resolve the public component and current documentation route. Accept case variations; do not invent components or silently turn Modal into Dialog. If artifacts are missing or stale, report the evidence limitation in audit mode instead of rebuilding them or treating stale output as a source defect.

1. **Audit.** Follow [Audit and findings](references/audit.md). Inspect actual exported callable contracts, implementation, tests, examples, styles, metadata, and documentation. Determine whether a problem belongs to component behavior, extraction/generation, or authored explanations. Report confirmed defects separately from suggestions and missing evidence. A clean audit is a valid result.
2. **Apply requested fixes.** Follow [Implementation and verification](references/implementation.md). Fix the responsible layer upstream, preserve precise compiler types, extend existing deterministic gates, rebuild matching artifacts, and synchronize consumers. Identify compatibility impact before changing accepted usage; only implement breaking changes when the request authorizes that impact.
3. **Handoff.** Show current versus proposed behavior in audits, or before/after results for applied fixes. Include evidence, checks actually run, pending diagnostics, and any unverified behavior. Never infer editorial approval from a passing script.

Read the active library's `docs/component-documentation/api-references.md` before evaluating display types. It owns the normalization rules and points to the compiler-aware generator and gates. Read `docs/component-documentation/templates.md` and current schemas when bundle structure or authoring is involved; do not freeze format versions in this skill.

Use [liquidify-component-docs](../liquidify-component-docs/SKILL.md) for requested full-page research, writing, examples, and useful figures. An API audit does not create a missing page or invoke native simulator/component-building workflows merely to fix documentation. Apple guidance can inform design decisions; actual Liquidify implementation and shipped artifacts prove React behavior.

Preserve presentation, routes, figures, package versions, and editorial status unless the requested fix requires a specific change. Never patch generated/vendor files, fabricate review receipts, publish, or promote documentation as part of this skill. Work on one named component by default; catalog-wide read-only gates do not authorize catalog-wide edits.

If a requested documentation fix includes a diagram of an API relationship, use `$liquidify-docs-image` and label the parts with their exported names.
