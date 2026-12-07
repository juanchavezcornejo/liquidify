---
name: liquidify-component-docs
description: Research and create Liquidify component documentation from Apple guidance and verified library behavior, including JSON, runnable examples, useful finished figures, validation and a reviewable preview. Use for one exported component or an explicitly requested batch; API implementation and official promotion are separate tasks.
---

# Liquidify component documentation

Deliver a complete **draft preview for the user to review**. Follow research → understand → plan content → author JSON/examples → produce useful figures → validate → show preview. Do not automatically record editorial approval or register an official route.

Locate the active library and website. Run `pnpm docs:inspect <name-or-slug>` in the library: it resolves public names case-insensitively and reports create, resume or audit mode. Unknown/internal names need a verified alternative; never invent a public component or silently map Modal to Dialog. Preserve existing work. Audit official/reviewed pages unless revision was requested; resume drafts without replacing unrelated author content.

Read the library's maintained `docs/component-documentation/templates.md`, current schemas/types, `research.md`, `writing.md` and `figures.md`. They own the format and conventions. Button's template JSON is the approved presentation example. Do not author parallel MDX, edit generated/vendor files, rename APIs, or invoke component-building/native-simulator workflows to write docs.

1. **Research and understand.** Follow [Research](references/research.md). Inspect exported callables, implementation, tests and matching shipped artifacts. Retrieve and read relevant official Apple sections; record why they apply and what changes on the web. Fetching is not reading. Apple informs design concepts; Liquidify evidence proves React behavior.
2. **Plan and write.** Follow [Writing](references/writing.md). Identify developer decisions, choose useful middle topics and runnable examples, then author `docs/components/<slug>/documentation/template.json` and its sources. Use generated facts and source-backed references; do not transcribe types, defaults, token values or override them.
3. **Produce useful figures.** For each component introduction, create one minimal illustration of its defining feature. Use generic labels distinct from its live example. Set `header.figure` to the illustration ID (normally `heading-artwork`). Render it once, directly after the header import code block and before Usage. Keep topic-specific diagrams beside the passage they explain. Follow [Figures](references/figures.md). Use `$liquidify-docs-image` for explanatory diagrams and schematics. Capture the running example when the figure shows actual appearance or behavior. Inspect both themes and final scale. Omit redundant images; never claim a placeholder or retained asset has new evidence.
4. **Validate and show.** Follow [Validation and handoff](references/workflow.md). Build and inspect the rendered preview, examples, prose and images together. Report actual checks, sources, assets and pending diagnostics. Leave editorial approval pending even when checks pass.

For recurring presentation changes explicitly in scope, use the shared generator or documentation renderer. Keep example-specific state and copy in the upstream example.

English is authoritative; Spanish and French remain pending. No package version changes, publication or automatic promotion are implied. For an explicitly requested batch, follow [Batch ownership](references/batch.md); keep component ownership disjoint and shared integration coordinator-owned.

For component contract defects or generated API-reference corrections, use [liquidify-api-quality](../liquidify-api-quality/SKILL.md). It audits first and applies fixes only when requested. Keep full-page research and content creation in this documentation skill.
