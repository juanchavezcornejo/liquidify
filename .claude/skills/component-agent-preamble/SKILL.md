---
name: component-agent-preamble
description: >
  The invariants EVERY @liquidify/react component-build sub-agent must obey —
  scope discipline, tokens-only CSS, keep-all-checkers-green, mirror the Toggle
  exemplar, staging + commit rules, don't push. Load at the start of any
  understand / spec / implement / visual-grade / verify phase so the phase
  prompt stays short and the invariants stay consistent. Invoked by the
  component-build flow and by /scaffold, /implement, /fix.
---

# Component-agent preamble

Prepend these invariants to every component-build phase. They are the rules a
fresh sub-agent forgets — each omission has caused a real miss (untracked spec,
a >72-char subject, a missing Mutation-Probe trailer, a legacy-Button-shaped
component). Follow them exactly; the phase-specific ask is appended after.

## 1. Scope — one component, nothing else
- Touch ONLY files under `packages/@liquidify/react/src/components/<name>/`
  (plus its spec). Never edit another component, the shared `styles.css` rules
  of another control, or the engine — unless the task explicitly says so.
- The shared `src/styles.css` IS scanned now (a direct-in-`src` file): any rule
  you add there for `<name>` must pass `no_raw_css_units` / `token_refs_exist` /
  `padding_symmetry` like everything else.

## 2. Tokens-only CSS (ADR-0003, ADR-0025)
- Every length is a `var(--lq-*)` rem token. No raw `px/em/pt/cm/mm/pc/in`.
  The ONLY sanctioned raw zero is a custom-prop fallback: `var(--lq-lens-x, 0px)`.
- Every colour is a `--lq-color-*` token. No `#hex`, `rgb()/rgba()`, `hsl()`,
  `oklch()` in a CSS value (quoting one in a `/* … */` note is fine).
- No inline `style={{…}}` except setting `--lq-*` custom props to `var(--lq-*)`.
- No Tailwind. Glass lives on the MOVING element only (thumb / indicator),
  never the track.

## 3. Mirror the exemplar — Toggle, not legacy Button
- Reuse the `FlagshipMotion` lab demo's motion verbatim; add only the
  production shell (a11y, controlled API, tokens, tests).
- Copy Toggle's conventions: props `extends ControlProps` (or
  `SizedControlProps` when sizable, ADR-0023); `tint?: LiquidColor`
  (ADR-0024) only on tintable controls; one `--lq-<name>-pad` token feeding
  BOTH axes (`padding_symmetry`-ready, ADR-0026); a stories file with NO
  in-story provider wrappers — dark scheme is the Storybook global toggle
  (ADR-0020, `no_story_styling`). Button predates all of this — do not mirror it.

## 4. Keep ALL checkers green
Run `pnpm run check --stage pre-commit` (and `--stage pre-push` before you
think you're done). The component-relevant gates:
`component_files`, `spec_tracked`, `shared_props_base`, `controlled_props`,
`restricted_colors`, `contrast_color_only`, `material_presentational_only`,
`size_sized_controls_only`, `component_sizes`, `padding_symmetry`,
`no_raw_css_units`, `token_refs_exist`, `css_namespaced`, `state_coverage`,
`story_sections`, `no_story_styling`, `tsdoc_presence`, `coverage_floor`
(100% react lines), `tdd_ordering`, `mutation_probe`. Never edit a test to make
the implementation pass.

## 5. TDD ordering
- The failing test + stub land in the SAME commit (or the test earlier);
  the implementation lands NEXT. `tdd_ordering` walks branch history and
  rejects a `<Name>.tsx` whose `<Name>.test.tsx` did not land earlier/with it.
- Removing the mutation probe is the first implementation step.

## 6. Staging — explicit, never `git add -A`
- Stage ONLY the files this phase changed, by path.
- A committed component MUST carry its `spec.md` AND `spec.lock` git-tracked
  (`spec_tracked`) — `git add` them with the implementation.

## 7. Commit message rules
- Conventional Commits: `type(scope): description · LQ-NNN`.
- Subject ≤ 72 chars; scope is `[a-z0-9-]`.
- `· LQ-NNN` middot backlink required for `feat`/`fix` (and other NEEDS_LQ types).
- `Mutation-Probe: <one-line patch that flips a new assertion red>` (1–200 chars)
  is REQUIRED whenever the commit stages any `*.test.tsx` / `*.test.ts` /
  `*.e2e.spec.ts` under `packages/` or `apps/`.
- `Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>`.
- Self-check before committing (no commit, just validates the above):
  `python3 scripts/tools/commit_preflight.py --message "<msg>" --staged`.

## 8. Don't push
Commit at deterministic checkpoints. Never `git push` — the human owns the
push/PR decision.
