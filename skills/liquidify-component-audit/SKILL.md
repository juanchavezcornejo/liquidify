---
name: liquidify-component-audit
description: Audit one exported Liquidify React component across API, behavior, accessibility, RTL, React, SSR, visuals, performance, SwiftUI alignment, and documentation. Use for comprehensive component reviews, Apple-guidance alignment, evidence-backed quality scoring, or release-readiness assessment. Produces actionable findings and verified 1–10 aspect scores without fixing components. For narrow API reviews use liquidify-api-quality; for documentation authoring use liquidify-component-docs. Batch audits are outside v1.
---

# Liquidify component audit

Audit any single public Liquidify component, including when the request uses its slug or different casing. Evaluation examples do not restrict the supported component catalog. Return an honest clean result when no defect is confirmed. The deliverable is reproducible evidence and useful next actions, not a quota of findings.

Requires Codex or Claude with filesystem and shell access, Python 3.11+, Node 22+, Git and the repository's pinned pnpm. Browser and assistive-technology evidence depends on available environments.

## Contract

```text
$liquidify-component-audit Button
$liquidify-component-audit Button --package <directory-or-tgz> --output <external-directory>
```

Resolve active library/site locations from the workspace and their package manifests. Read applicable project instructions. Use `pnpm docs:inspect <component>` to resolve the public symbol, source and import path; this command does not prove artifact freshness. Do not silently map Modal to Dialog or invent a subpath for a root-only export. If metadata is missing, resolve against the declared source inventory provisionally and rerun inspection after an isolated build. With only a package, use its metadata/exports and disclose the missing source context.

This skill never edits the original library/site, authors documentation, changes review receipts, installs dependencies into those checkouts, or applies fixes. It may build and test a captured copy. The older API skill's prohibition on in-place rebuilding remains intact. Requests to apply findings go to a separate implementation task; an audit itself is not a fix authorization.

For multiple components, explain the one-component contract and ask which to start with unless the user already selected an order. Do not silently claim a batch review. No Notion, marketplace, paid audit service or plugin is required.

## Procedure

1. **Identity and isolation.** Read [execution](references/execution.md). Capture source files, untracked work, locks, versions and existing artifact identities. Use `scripts/audit.py snapshot` to create an external disposable copy. Capture the site separately when used. Never use a worktree of HEAD as a substitute for dirty working-tree content. Keep supplied-artifact limitations separate from fresh-candidate results.
2. **Applicability.** Read [criteria](references/criteria.md) and [scenario profiles](references/profiles.md). Initialize all 44 criteria with `scripts/audit.py init --profile <family> --environment <actual-environment>`; repeat the environment option as needed. Review every generated requirement's applicability before testing. Keep immutable scenario IDs/descriptions, including reviewed exclusions. Add target-specific cases rather than replacing minima. Record the environments actually exercised. Defer LQ-901: do not fetch, verify or require it. Keep `releasePolicy: deferred` internally; it creates neither findings nor a score penalty. A missing tool, source or failing setup is untested, not inapplicable.
3. **Sources.** Read [Apple evidence](references/apple.md) for Apple/SwiftUI judgments and use `references/apple-sources.json` to locate relevant primary sources. Discovery and old review receipts do not establish current alignment. Pin the content actually used, selected section, relationship and expected web adaptation. Read [React practices](references/react.md), verify the captured runtime and declared support range, and apply version-appropriate guidance. React/HTML/WCAG/ARIA govern web correctness; matching artifacts prove Liquidify behavior.
4. **Checks.** Follow the criterion procedures and execution reference. Use [composition recipes](references/composition.md) for applicable input-in-overlay, form, nested overlay, RTL portal, IME and active-cleanup scenarios. Audit one target; peers provide the fixture. Reuse API/export validators, focused unit/browser tests and packed-consumer harnesses. Add focused temporary probes where needed. Capture complete raw results; filtered axe output cannot prove contrast. Before confirming any accessibility defect, exercise normal, OS increased contrast, app-controlled increased contrast and supported forced colors in light/dark, capturing actual computed colors and relevant behavior. Assess whether a conforming alternate presentation is reachable. Missing mode evidence stays unresolved internally; see [reporting](references/reporting.md). High contrast does not excuse keyboard, naming or focus failures that persist. Distinguish test runner failure from component failure. Do not infer keyboard behavior from a screenshot, real Safari from WebKit, or screen-reader output from axe.
5. **Findings.** Separate confirmed defects, recommendations and evidence gaps. Each defect needs observed/expected behavior, reproduction, evidence, severity and blocking rationales, compatibility impact, owning layer and a regression check. Explain observed impact and the applicable policy before declaring a blocker; missing evidence cannot justify escalating severity. Supported React patterns, intentional adaptations and missing new-format templates are not automatic defects. Deduplicate a root cause shared by several criteria. Compare against a native or isolated control when composition leaves ownership ambiguous.
6. **Report.** Follow [reporting](references/reporting.md). Bind observations to an exact audit target and evidence files. Run `validate` and `render`; calculate scores only with the helper. Verify original snapshots before delivery. Keep precise remaining manual checks in JSON. The report can be complete while component verification remains incomplete. Before comparing scores, run `eligibility report.json --compare other.json`; unequal profiles, environments, applicability, required scenarios or unresolved coverage prevent numeric ranking.

## Scoring and gates

Use eleven aspects: API, Behavior, Accessibility, Localization, Code quality, Conventions, SSR, Visuals, Performance, Documentation and Apple fidelity. React checks map to Code quality; SwiftUI and Apple checks share Apple fidelity. Conventions require cited project rules, never personal preferences.

Each aspect scores `1 + 9 × passed / (passed + failed)` using completed criterion outcomes. Unknown/N/A do not enter the denominator. Show one decimal, Partial when applicable verification remains incomplete, and Not verified with no number when no checks are completed. Global is the equal mean of scored aspects and is Partial whenever applicable verification remains incomplete. Recommendations and deferred release policy do not lower scores.

HTML contains only the global bar, aspect bars ordered lowest to highest (unverified last), a compact color legend, then actionable findings with aspect, severity, impact and proposed fix. Use red below 4, amber below 7, teal below 9, green from 9–10, gray for unverified; include text labels and values. Order confirmed defects by severity, then recommendations. Preserve Blocking labels regardless of the average. Evidence, unresolved checks and manual procedures stay in JSON. Release certification is a separate future task.

Read [reporting](references/reporting.md) before making applicability or severity decisions. The helper validates structure and hashes, not the truth of an interpretation; review whether the cited evidence actually establishes the claim.

## Progressive references

- [Execution and commands](references/execution.md): snapshots, package-only runs, candidate builds, browser evidence, preservation.
- [Criterion procedures](references/criteria.md), [catalog](references/criteria.json): 44 checks mapped to eleven aspects.
- [Scenario profiles](references/profiles.md), [profile catalog](references/profiles.json): immutable minima, reviewed applicability, provenance and ranking eligibility.
- [React practices](references/react.md), [primary sources](references/react-sources.json): version-aware correctness, lifecycle, composition and measured performance.
- [Composition recipes](references/composition.md): setup, actions, assertions, ownership and evidence for concrete integration scenarios.
- [Apple authority and recovery](references/apple.md), [source index](references/apple-sources.json): reviewed mappings and discovery limits.
- [Reports and scoring](references/reporting.md), [JSON Schema](references/report.schema.json): states, findings, evidence, calculations and concise HTML/Markdown.
- [Runtime adapters](references/runtimes.md): portable Codex/Claude usage and unavailable tools.
- [Evaluation](references/evaluation.md): severity calibration, false blockers, unfamiliar source-first runs, baseline comparisons and acceptance.
- [Provenance](references/provenance.md): upstream inspiration, licenses and revisions.

The canonical skill lives in the library's `skills/` directory. Installed copies/links must refer to the same version. Do not edit the installed copy independently.

When a finding calls for an explanatory diagram, name `$liquidify-docs-image` in the documentation handoff. Use observed component captures as visual audit evidence.
