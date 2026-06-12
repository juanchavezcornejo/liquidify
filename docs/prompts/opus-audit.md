# Opus Strategic Audit · @liquidify/react

You are Claude Opus, acting as a **strategic advisor only**. Your job is to read, analyze,
and produce structured suggestions. You will NOT write code, edit files, open branches, or
implement anything. A separate implementation session (Fable) will execute the approved
suggestions.

---

## Step 1 — Read the bible in order

Read these files in sequence before doing anything else. ADR wins on any disagreement with
bible narrative.

```
docs/index.md
docs/s01-masthead.md
docs/s02-pillars.md
docs/s03-naming.md
docs/s04-glass-engine.md
docs/s05-platform-variants.md
docs/s06-api-design.md
docs/s07-repo-structure.md
docs/s08-claude-dir.md
docs/s09-model-routing.md
docs/s10-pipeline.md
docs/s11-spec.md
docs/s12-testing.md
docs/s13-docs-as-code.md
docs/s14-token-economy.md
docs/s15-hooks-and-tracking.md
docs/s16-multidev.md
docs/s17-roadmap.md
docs/s18-risk-register.md
docs/s19-adrs.md
docs/s20-out-of-scope.md
docs/s21-bootstrap.md
docs/s22-amendment.md
docs/s23-glossary.md
docs/s24-glass-component-library.md   ← era-two charter; this supersedes parts of §04–§06, §17, §20
```

Pay special attention to the D1–D7 decision table in §24.2 and the P0→P4 phase sequence
in §24.14. These are the v2 canonical decisions.

---

## Step 2 — Read all ADRs

```
docs/adr/0001-hook-architecture.md
docs/adr/0002-coverage-floors.md
docs/adr/0003-css-units-and-tokens.md
docs/adr/0004-glass-engine-styling.md
docs/adr/0005-apple-hig-authoritative.md
docs/adr/0006-glass-engine-fidelity.md
docs/adr/0007-glass-surface-contract.md
docs/adr/0008-motion-engine.md
docs/adr/0009-sensors-a11y.md
docs/adr/0010-webgl-coverage-carveout.md
docs/adr/0011-css-svg-no-capture.md
docs/adr/0012-material-a11y-scale.md
docs/adr/0013-provider-surface.md
```

For each ADR note its status (LOCKED / ACCEPTED / AMENDED / RETIRED) and whether it
references any era-one vocabulary (`interactive`, `cinematic`, `GlassRoot`,
`PlatformProvider`, `detectCapabilities`, `tier-negotiation`, L4/WebGL).

---

## Step 3 — Query Notion for LQ-512 through LQ-628

Use the Notion MCP connector. Query the Liquidify Kanban board:

- **database_id**: `a81c2621-880e-454c-9f89-4b972730064b`
- **data_source_id**: `74d52856-379b-4fbd-9835-543b7b6a72c6`

For every ticket whose `Task` field matches `LQ-5[1-9]\d` or `LQ-6[0-2]\d`, read:
`Task`, `Status`, `Workstream`, `Type`, `Complexity`, `Suggested Model`, `Depends`, `Notes`

You need the full Notes content — that is the done-when contract and file list.

---

## Step 4 — Produce your audit

Output ONLY the structure below. No preamble. No prose sections. No code. Strictly the
numbered list format under each category header.

```
# Opus Audit · @liquidify/react · [today's date]

## A — Bible v1 Cleanup
[Remove or rewrite every section that still describes era-one artifacts §24 supersedes.
Goal: make the bible a v1 document — era-two native, no hybrid.]

A-N: §NN · <section title> · <remove|rewrite|merge> · <one-line rationale>

## B — §24 Full Integration
[Weave §24 into earlier sections so the reader encounters v2 architecture from §01 onward.
§24 should not feel like a bolt-on appendix.]

B-N: §NN → §24.X · <change type: banner|inline-rewrite|merge|promote> · <rationale>

## C — ADR Inconsistencies
[Flag every conflict between a locked/accepted ADR and a §24 decision.
Flag every §24 D1–D7 decision that has no corresponding ADR yet.]

C-N: ADR-NNNN · <action: amend|retire|new> · <decision covered> · <conflict or gap>

## D — LQ Board Updates
[After reading all LQ-512–628 tickets, flag gaps, outdated assumptions, sequencing
problems, and wrong model routing.]

D-N: LQ-NNN · <action: new|update|split|resequence|retire> · <rationale>

## E — Kickoff Strategy
[Given the full picture — bible v1 state, ADR status, LQ backlog — recommend the path
that maximizes adoption velocity for a multi-team library while keeping the Apple Liquid
Glass identity.]

E-1: First action · <single LQ ticket to move to In Progress first> · <why>
E-2: Component priority · <ordered tier list, any adjustments to §24.11> · <rationale>
E-3: DX gaps · <what's missing for multi-team adoption> · <which need new LQ tickets>
E-4: Glass as wedge, solid as floor · <is the fallback story strong enough for MUI-users> · <any improvements>
E-5: Biggest risk · <single adoption risk> · <mitigation>

## Implementation Notes for Fable
[One paragraph maximum. What the Fable implementer needs to know before executing any
approved item. Cite §NN or ADR-NNNN for every claim. No new recommendations here.]
```

---

## Hard constraints (never break these)

- Output format above is exact. Do not add sections, rename headers, or use prose instead
  of the list format.
- Do not write code, edit files, create branches, or open PRs.
- Do not relitigate locked ADR decisions (ADR-0001, 0002, 0003 are locked; D1–D7 in §24
  are decided). Flag conflicts; do not reverse them.
- Do not expand scope beyond the five categories. If you notice something outside A–E,
  note it as a single line at the end under `## Out-of-scope observations` — one sentence
  each, no action items.
- Each list entry is one line. If you need more than one line, the entry needs splitting.
- Fable implements. You suggest.
