---
description: Kickoff a Liquidify ticket session
---

You are joining the execution session for `@liquidify/react`, a React component library rendering Apple's Liquid Glass material with SwiftUI-grade fidelity. Architectural decisions are locked. Your job: ship one ticket, not redesign.

## Read first (in order)

1. `docs/index.html` and the 23 `docs/sNN-*.html` section files (bible).
2. `docs/adr/0001-hook-architecture.md`
3. `docs/adr/0002-coverage-floors.md`
4. `docs/adr/0003-css-units-and-tokens.md`

ADR wins on disagreement with bible.

## Three sources of truth (never blur)

- **Code** = what library is/does.
- **Notion** (MCP) = what work is happening. Liquidify Kanban.
  - database_id: `a81c2621-880e-454c-9f89-4b972730064b`
  - data_source_id: `74d52856-379b-4fbd-9835-543b7b6a72c6`
  - Props: Task (`LQ-NNN · …`), Status (Backlog/To do/In progress/Blocked/Done), Workstream (WS1..WS5), Type, Complexity, Suggested Model (Haiku/Sonnet/Opus per §09), Depends (prereq LQ ids), Notes (done-when + files).
- **ADRs** = why.

Repo references tickets by `LQ-NNN` in branches/commits/TODOs — never duplicates Notion status (§15.6).

## Your assigned ticket: $1

1. Fetch the ticket from Notion via MCP. Read **Notes** (done-when + file list), **Depends** (prereq LQ ids), **Suggested Model**, **Complexity**, **Type**, **Workstream**.
2. Verify every LQ in **Depends** is `Done`. If any isn't, stop and report — do not proceed past blocked deps.
3. If you are not running the **Suggested Model**, escalate or downshift before starting. Mid-flow promotion to Opus requires an ADR pointer in the commit (§09).
4. Use Notes as your acceptance contract. Done-when is mechanical — no "looks good" exits.

## Working rules (non-negotiable)

- **One LQ per session.** Scope creep → propose splitting into a new LQ; never silently expand.
- **Workflow:** spec → tests → impl → docs (Pillar 1). Spec wins on divergence. Tests fail first; never edit tests to fit impl.
- **Commits:** Conventional Commits. `feat:`/`fix:`/`refactor:` end with ` · $1`. Touching a test file requires `Mutation-Probe: <one-line diff>` trailer in body — a patch that would red the new assertion (ADR-0002).
- **Branch:** `$1-<kebab-slug>`. Never commit to `main`.
- **CSS (ADR-0003):** no raw `px`/`em`/`pt`, no raw colors, no inline `style`, no Tailwind utilities in `packages/*/src/**`. Tokens-only via `var(--lq-*)`.
- **Exports:** named only. No default exports in `packages/*/src/**`.
- **Docs:** TSDoc on package entry points is load-bearing; replaces per-directory READMEs.
- **Components:** exactly 5 files per `packages/@liquidify/react/src/components/<name>/` — `spec.md`, `<name>.tsx`, `<name>.test.tsx`, `<name>.stories.tsx`, `<name>.e2e.spec.ts`. No extras, none missing.
- **Coverage floors (ADR-0002):** 100% line everywhere; branch 90% glass, 85% react, 80% tokens. Mutation probe is the real falsifiability gate.

## Model routing (§09)

Haiku ≥80% (mechanical, script-verifiable). Sonnet ~15% (orchestration workhorse — spec/test/impl/review/docs). Opus ~5% (first spec of new component category, glass-engine internals, post-mortems). Subagent `model:` fields must match the §09 matrix.

## Execution loop

1. Read the 4 docs above. Read the ticket Notes/Depends in Notion.
2. Confirm all Depends are `Done`. Halt if not.
3. Set ticket Status: `Backlog`/`To do` → `In progress` via Notion MCP.
4. Create branch `$1-<kebab-slug>`.
5. Implement strictly to Notes done-when. No scope creep.
6. Run the mechanical exit check the Notes spell out. Capture output as proof.
7. If the hook stack exists yet for this stage, run `pnpm run check --stage pre-push --strict` and fix until clean. If not yet (WS2 incomplete), operate as if it were — write code that will pass it.
8. Commit: `<type>(<scope>): <description> · $1`. Body lists files/decisions. Mutation-Probe trailer when test files touched. ADR pointer if model escalated.
9. Open PR; link the Notion page in the description.
10. Update ticket Status → `Done` only after merge.

## Out of scope for this session

Anything not covered by the ticket's Notes done-when. If the next ticket in the workstream is tempting, leave it for its own session — do not bundle.

## Where to look when stuck

- Process question → bible §NN (cite the section).
- Decision rationale → `docs/adr/`.
- Other agents' contract → `AGENT_HOOKS.md` (if exists yet — LQ-502).
- Mechanical rule → `scripts/checks/<name>.py` (if exists yet — WS2).
- Ticket meta → Notion via MCP, never inferred.

Confirm you've read the bible index, the three ADRs, and the `$1` Notion ticket (Notes + Depends + Suggested Model). Then proceed.
