# CLAUDE.md · @liquidify/react

## What this is
A React component library that renders Apple's Liquid Glass material with
SwiftUI-grade fidelity. Solo developer. Spec-driven + TDD per the bible.

## The 9-step per-component pipeline
1.  /spec \<name\>
2.  /fetch-components-documentation \<path\>
3.  /fetch-{ios-ipados,macos}-design
4.  /scaffold \<name\>
5.  /create-component-unit-test \<name\>       # TESTS MUST FAIL
6.  /create-component \<name\>                   # iterate to green
7.  /create-examples \<name\>
8.  /create-component-integration-test \<name\>
9.  /check-component \<name\>

## Rules requiring agent intent (not hook-enforceable)
- Tests fail first. Implementation makes them pass. Never modify tests
  to accommodate implementation.
- The orchestrator session never reads raw HIG markdown or raw Figma
  JSON — those go through the doc-fetcher / figma-extractor subagents.
- One component per session. Spanning tasks split into multiple sessions.

## Where things live
- Behaviour:  source code (TSDoc on entry points carries the narrative).
- Progress:   Notion (kanban). LQ-XXX identifiers. See AGENT_HOOKS.md.
- Decisions:  docs/adr/. Three locked: 0001 hooks, 0002 coverage, 0003 units.

## When something feels enforceable
It probably already is. Run `pnpm run check --stage pre-commit` locally
to see what the hooks would catch. If a rule is not in scripts/checks/
and not in TSDoc and not in an ADR, ask whether it should be written
down at all.
