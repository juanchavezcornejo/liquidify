# CLAUDE.md · @liquidify/react

## What this is
A React component library that renders Apple's Liquid Glass material with
SwiftUI-grade fidelity. Solo developer. Spec-driven + TDD per the bible.

## The per-component pipeline (simulator-driven)
The authentic reference is the live demo-app (`~/Projects/demo-app`) on the iOS-26
simulator — real Apple Liquid Glass via the OS-native `.glass`. It is **read-only**.
See ADR-0027 + `scripts/sim/README.md`.

1.  /capture-reference \<name\>   # drive the sim (light+dark, diagonal bg) + read
                                 #   demo-app Swift source → sim-brief.md + refs/sim/\<name\>/
2.  /understand \<name\>          # component-researcher: sim frames + source + HIG → understand.md
3.  /fetch-components-documentation \<name\>   # doc-fetcher: prop/colour/a11y names (optional)
4.  /plan-spec \<name\>           # spec-writer → spec.md (+ spec.lock); spec_validate gate
5.  /scaffold \<name\>            # 5-file folder from the Toggle exemplar
6.  /implement \<name\>           # TDD to green, then /loop: render → grade vs refs/sim → fix
7.  /check-component \<name\>     # visual-reviewer: perceptual parity vs the authentic sim render

Reference gathering: Figma extraction is dormant (values already captured);
recorded-video reference is retired; doc-fetcher stays for prop/colour/a11y names.
HIG remains the design-intent authority (ADR-0005). The simulator is the fidelity
oracle; the committed Playwright baselines remain the regression gate.

## Rules requiring agent intent (not hook-enforceable)
- One component per session. Spanning tasks split into multiple sessions.
- The demo-app (`~/Projects/demo-app`) is a **read-only** reference — build /
  install / launch it via `scripts/sim/`, never edit its source (ADR-0027).

## Rules previously agent-intent, now deterministically enforced
- Tests fail first. Implementation makes them pass. Never modify tests
  to accommodate implementation. → `tdd_ordering` (pre-push) walks branch
  history from `merge-base origin/main..HEAD` and rejects any added
  `<Name>.tsx` whose matching `<Name>.test.tsx` did not land in an
  earlier or the same commit. Layered with `mutation_probe` (commit-msg).
- The orchestrator session never reads raw HIG markdown or raw Figma
  JSON — those go through the doc-fetcher / figma-extractor subagents.
  → `no_raw_refs` (pre-commit) refuses staged paths matching the agent-
  private bundle conventions (`tmp/refs/**`, `*-figma.json`, `hig-raw/`,
  …) AND refuses any text file whose contents carry the bundle-template
  signatures (`# … reference bundle` header, `## Apple HIG` + `## React
  / web` section pair, figma-extractor JSON-schema fingerprint).

## Where things live
- Behaviour:  source code (TSDoc on entry points carries the narrative).
- Progress:   Notion (kanban). LQ-XXX identifiers. See AGENT_HOOKS.md.
- Decisions:  docs/adr/. Three locked: 0001 hooks, 0002 coverage, 0003 units.

## When something feels enforceable
It probably already is. Run `pnpm run check --stage pre-commit` locally
to see what the hooks would catch. If a rule is not in scripts/checks/
and not in TSDoc and not in an ADR, ask whether it should be written
down at all.
