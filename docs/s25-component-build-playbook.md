§25
## Component-build playbook.
The orchestration narrative for building one `@liquidify/react` component end to
end. §10 lists the nine-step pipeline and its exit gates; §11 the spec schema;
§15 the enforcement hooks. This section is the *method* that produced Toggle,
Slider, and Segmented at ~9/10 fidelity — the phase flow, the patterns that
worked, and the friction to design out. The per-phase invariants are NOT
restated here; they live once in the `component-agent-preamble` skill (§08),
which every phase loads.

### The six-phase flow
Each phase is a schema'd sub-agent (registered under `.claude/agents/`, §08;
routed per §09). A phase gates the next: the spec must pass `spec_validate`
before implement; unit tests must be green before visual-grade.

| Phase | Agent | In → Out | Exit gate |
| --- | --- | --- | --- |
| understand | component-researcher | HIG/SwiftUI/ARIA → `understand.md` (+ SwiftUI→React API map) | brief cites every claim |
| view-video | video-analyst | `refs/video/<name>/.frames` → `behavior.md` | timings frame-cited |
| plan-spec | spec-writer | brief → `spec.md` (+ `spec.lock`) | `spec_validate` green, spec tracked |
| implement | implementer | spec + failing tests → `<name>.tsx` + stories | unit tests green, 100% react lines |
| visual-grade | visual-reviewer | render vs `refs/screens/<name>` → polish | pixel-graded vs reference |
| verify | (gates) | the tree → pre-push | all checkers green, baselines committed |

The flow is wrapped as the `component-build` Workflow
(`scripts/workflows/component-build.js`): one deterministic, resumable run with
an internal visual-grade loop, instead of hand-launched per-phase agents.

### Patterns that worked — keep them
- **Reuse the lab, then productionise.** Each component already existed as a
  `FlagshipMotion` lab demo; lift the motion verbatim, then add the production
  shell (a11y, controlled API, tokens, tests). Do not rebuild motion.
- **Mirror the latest exemplar.** Each component copies the conventions of the
  previously shipped one — Toggle today, never legacy Button (§06, ADR-0023).
  Drift stays near zero.
- **Reference-driven visual grading.** The highest-quality lever: render a
  matrix (`pnpm component:shots <name>`), grade pixel-measured against the
  owner's Apple screenshots (`refs/screens/<name>`), iterate. Every component
  reached ~9/10 this way.
- **Deterministic enforcement over review.** The checkers (§15) make
  "is it compliant?" a green/red question a reviewer would miss.
- **TDD commit ordering.** Failing test + stub in one commit, impl next —
  satisfies `tdd_ordering`; the mutation probe is the falsifiability signal.

### Friction to design out — avoid them
- **No per-phase bespoke prompts.** The invariants live once in the preamble
  skill; a phase prompt is the short phase-specific ask plus that skill.
- **No ad-hoc background agents racing on shared files.** The Workflow owns the
  transaction boundary and staging (never `git add -A`); it resumes after a
  dead process instead of losing a verdict.
- **No legacy-Button scaffold.** `/scaffold` seeds from Toggle (§06) so a new
  component starts compliant, not migrated by hand.
- **No unscanned surface.** The shared `styles.css` and direct-in-`src` files
  are linted (ADR-0025); a checker glob that skips them is the bug class
  `scripts/test_checker_globs.py` now guards.

### Cross-references
§06 API design · §08 the `.claude` directory · §09 model routing · §10 pipeline
· §11 spec · §12 testing · §15 hooks. ADRs: 0023 control hierarchy, 0024
restricted colours, 0025 absolute units, 0026 equal padding.
