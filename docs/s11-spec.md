§11 
## The spec contract.
The spec is the source of truth. Code is a compiled artefact of the spec; tests are a falsification harness against the spec; documentation is a translation of the spec for consumers. If any of those four diverge, the spec wins and the others are wrong. This sequence — spec → tests → impl → docs — is non-negotiable. Bible · Vol I · Ch VIII · Phase 2
### Spec schema (mandatory sections) 
```
What user problem does this component solve. One paragraph. No jargon.

- TypeScript signature (props + ref + events).
- SwiftUI-equivalent signature (modifiers).
- Default values for every optional prop.
- Polymorphism rules (asChild? composition? render-prop?).

- Layer composition (which of the three CSS/SVG layers L1–L3 does this surface use? §04 · §24.3).
- Material scale: behaviour at frosted / regular / clear, and the solid a11y fallback (§24.5 · ADR-0012).
- Token references (variant → token map). NEVER hard-coded values.
- Motion: durations, easings, reduced-motion behaviour.
- Platform variants: differences for iOS / iPadOS / macOS.

- States: rest / hover / focus-visible / active / disabled / loading / error.
- Keyboard: which keys do what. Tab order. Focus trap rules if overlay.
- Pointer: hit-target size (≥ 44px on iOS, ≥ 24px on web).
- Screen reader: role, label, description, live region behaviour.

- WCAG 2.2 AA contrast on every state, on every variant.
- Reduced motion fallback.
- Forced-colors mode behaviour.

- Empty / null / undefined.
- Long content / overflow.
- RTL.
- Dynamic Type / browser zoom 200%.

- Unit tests: list of behaviours (one assertion per behaviour).
- Integration: list of cross-component interactions.
- Visual: list of states to snapshot.
- E2E: list of user flows (if any).

Explicitly enumerate. Future-version intent goes here, not in code TODOs.

- Q: ... → status: open | answered (link to ADR) | deferred.

- 2026-MM-DD · @handle · what changed · ADR pointer (if locked spec).

- Spec author: @handle · YYYY-MM-DD
- Reviewer:    @handle · YYYY-MM-DD
- Lock date:   YYYY-MM-DD (after which §12.5 freeze applies)
```

### Mechanical validation 
`scripts/spec_validate.py` is the gatekeeper. It runs as a `PostToolUse` hook on any edit to `spec.md`, and again in CI. The validator checks structural compliance only — it does not judge content. Content is judged by humans at step 4 of the pipeline. 

| Validator rule | Severity | Rationale |
| --- | --- | --- |
| All 11 sections present, in order, with the canonical heading text | Error | Reordering breaks the agent's pattern matching. Humans skim by section number. |
| Section 2 contains a fenced TS code block typechecking against the workspace | Error | The TS signature is the source. tsc --noEmit on extracted blocks. |
| Section 3 references only existing token names | Error | Cross-checks token name strings against tokens/build/web/tokens.json. Catches typos and stale references. |
| Section 5 contains the literal phrase "WCAG 2.2 AA" | Warn | Trivial guard against silent floor-lowering. |
| Section 7 lists ≥ 1 unit, ≥ 1 visual, ≥ 0 e2e behaviours | Error | Every component must have at least one behavioural unit test and at least one visual snapshot. E2E is optional per component but mandatory for one-per-category. |
| Section 11 has spec-author + reviewer signatures before status flips to locked | Error | The lock-step is the moment the spec becomes load-bearing for tests. Two-person rule. |
| If status is locked, a spec_locked.json sibling exists and contains a hash of the file | Error | Locked specs are immutable except via the §11.5 amendment protocol. Hash mismatch = unsanctioned drift. |

### The sprint-freeze rule 
> **Rule** — Never Hook-enforced (CI) Mutate a locked spec.md mid-sprint without an ADR. Once a spec is locked (section 11 sign-off complete, status flipped, hash recorded), the file is read-only for the duration of the sprint. CI rejects any diff to a locked spec unless the same PR adds a new ADR file under docs/adr/ referencing the spec by name and explaining the change. The hash in spec_locked.json is regenerated as part of the ADR commit. Rationale: tests are written from the locked spec. If the spec moves, the tests' contract moves underneath them, and the falsifiability guarantee from §10 collapses. The amendment protocol (§22) is how legitimate changes are introduced; the hook is there to prevent a tired developer at 2am from "just tweaking the spec to match the impl"— the inversion that the bible warns about repeatedly. Bible · Ch XVII · Trick 06
### When spec and code disagree 
  1. **Spec is right, code is wrong.** Default assumption. Fix the code, add a regression test under `tests/regression/` (§12).
  2. **Code is right, spec is wrong.** Possible but rare. Open an ADR. The ADR must answer: how did the spec get this wrong? What review step missed it? Should the validator check for this category in future?
  3. **Both are wrong.** Always possible. The ADR documents the third path and the spec is updated, the code is updated, the tests are updated — all in the same PR, gated by spec-review re-sign-off.
