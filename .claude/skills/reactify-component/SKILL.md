---
name: reactify-component
description: >
  Retrofit an already-built @liquidify/react component's PUBLIC API so it reads
  like a world-class React library AND mirrors its SwiftUI source vocabulary —
  so a Swift developer feels at home. Fetch the SwiftUI surface via doc-fetcher,
  map every initialiser/modifier to the best React prop name, propose an
  old→new rename plan for human sign-off, then apply it in lockstep across
  .tsx / test / e2e / stories / spec, keeping every checker green. Use in
  /reactify-component, or whenever auditing/renaming a component's public API.
  Naming and shape only — never behaviour, never visuals.
---

# reactify-component

## What this is (and is not)

A **retrofit** pass on a component that is already built and committed. It makes
the component's public API two things at once:

1. **Idiomatic React** — named exports, the controlled/uncontrolled triad,
   `on<Event>` callbacks, a single `variant`/`size` union instead of boolean
   soup, sensible defaults, `forwardRef`.
2. **Apple-faithful** — every prop traceable to a SwiftUI initialiser or
   modifier, so a Swift developer recognises the surface (`tint`, `disabled`,
   `label`, the `.toggleStyle` → `variant` translation).

It is **not**:
- a new build → that is the `/implement` pipeline (spec → tests → impl).
- a visual/parity pass → that is `/check-component` (vs `refs/sim/<name>/`).
- a behaviour change → renaming and re-shaping the API only; the rendered
  pixels and the state machine stay byte-identical.

## Before anything: load the preamble

Load **component-agent-preamble** first. Its invariants govern this pass:
one-component scope (preamble §1), tokens-only CSS (§2), keep ALL checkers green
(§4), explicit staging (§6), commit rules (§7), **don't push** (§8). Everything
below assumes those are in force.

## The pipeline

```
doc-fetcher (SwiftUI vocab)  →  audit current API  →  rename PLAN  →  human OK
   →  apply in lockstep (spec → tsx → tests → stories → index)  →  hooks green  →  commit
```

### Step 1 — get the SwiftUI vocabulary (never raw)

Dispatch the **doc-fetcher** subagent for the SwiftUI control →
`tmp/refs/<name>.md`. The `no_raw_refs` pre-commit hook blocks raw doc dumps in
the session, so the vocabulary ALWAYS arrives through doc-fetcher. Harvest:
initialisers, bindings (`isOn:`, `value:`, `selection:`), modifiers (`.tint`,
`.disabled`, `.controlSize`, `.toggleStyle`, `.labelsHidden`), label closures,
and the backing enums (`ControlSize`, style enums). If `tmp/refs/<name>.md`
already exists from `/fetch-components-documentation`, reuse it.

### Step 2 — audit the current public API

Read `<name>.tsx` (`<Name>Props` interface, named exports, TSDoc) and the spec's
`### SwiftUI → React prop map`. Inventory every PUBLIC prop: name, type,
controlled/uncontrolled role, callback shape, default. Note what the base
(`ControlProps` / `TintableControlProps` / `SizedControlProps`) already supplies
so you never propose re-declaring an inherited axis.

### Step 3 — the translation rules

Derive convention from THIS codebase, not generic React. The repo's actual
conventions (Toggle + SegmentedControl exemplars):

**Bases & inherited axes — inherit, never re-declare (ADR-0016/0023):**
- `extends ControlProps` (interactive, tint-free) / `TintableControlProps`
  (adopts the system accent) / `SizedControlProps` (has a size axis). These give
  `className`, `ref`, `asChild` — and `tint` / `size` on the richer bases.
- `tint?: LiquidColor` is the `.tint(_:)` analogue — the 13 restricted system
  colours (ADR-0024). Only on tintable controls.
- `size?: Size` (subset of `mini·small·regular·large·xlarge`, ADR-0018) is the
  `.controlSize(_:)` analogue. Only on sizable controls; `regular` default.
- A control NEVER exposes `material` / `perf` — that is `PresentationalProps`
  only.

**The controlled triad (ADR-0015) — match the codebase, the callback is `onChange`:**
- **Value-bearing** control → `value?` (controlled) · `defaultValue?`
  (uncontrolled seed) · `onChange?: (next: V) => void`.
- **Boolean** control → `checked?` · `defaultChecked?` ·
  `onChange?: (checked: boolean) => void`.
- The callback fires in BOTH modes. Do **not** invent `onValueChange` — the
  library's triad callback is `onChange` (see Toggle, SegmentedControl).

**SwiftUI → React (this library) name map:**

| SwiftUI | React prop | Rule |
|---|---|---|
| `isOn: Binding<Bool>` | `checked` / `defaultChecked` + `onChange` | drop `is`; web boolean idiom |
| `value: Binding<V>` / `selection:` | `value` / `defaultValue` + `onChange` | controlled triad |
| `.disabled(_)` / `isEnabled` | `disabled` (inverted) | native `disabled` attr, no `aria-disabled` |
| `label: { Text(…) }` | `children` | visible text content |
| icon-only / `.labelsHidden()` | `aria-label` / `aria-labelledby` | nameless control → `Pick<AriaAttributes,…>` |
| `.tint(_:)` | `tint?: LiquidColor` | restricted palette (ADR-0024) |
| `.controlSize(_:)` | `size?: Size` subset | only sizable (ADR-0018) |
| `action: () -> Void` (Button) | `onClick` | web event idiom |
| `ForEach`/data array | `items: readonly <Name>Item[]` | model array, `{ value, label, disabled? }` |
| `.toggleStyle(.switch/.button)` | `variant: "switch" \| "button"` | style modifier → `variant` union |
| any style/appearance enum | single `variant` union | not multiple booleans |

**React best-practice checklist (point 1):**
- Named exports only: `export { <Name> }` + `export type { <Name>Props }`;
  props interface is `<Name>Props`, every field `readonly`.
- `forwardRef` to the semantic root (the `ref` axis comes from the base).
- Controlled AND uncontrolled both work; never switch modes mid-life;
  `value`/`checked` (controlled) is exclusive with `defaultValue`/`defaultChecked`.
- Booleans default `false`; no negated names (`disabled`, never `enabled`).
- `on<Event>` handlers receive the NEXT semantic value, not the raw DOM event.
- Enumerated visual choices collapse to ONE string union (`variant` / `display`
  / `size`) — never a fan of booleans.
- Every optional prop carries a TSDoc `@defaultValue` (`tsdoc_presence`).
- **No back-compat aliases.** Engine-v1, solo project — rename clean and delete
  the old name; do not keep a deprecated passthrough.

### Step 4 — produce the rename plan (present to the human FIRST)

API sign-off is human-owned in this repo (specs are human-locked). Present a
table BEFORE editing:

| current | → proposed | SwiftUI source | why |
|---|---|---|---|
| `on` | `checked`/`defaultChecked` | `isOn: Binding<Bool>` | boolean triad; drop `is` |
| … | … | … | … |

Mark each row breaking / non-breaking, and list props that are already correct
(no-op). Wait for approval before touching source.

### Step 5 — apply in lockstep (on approval)

Rename in THIS order so the checkers stay coherent at every step:

1. **`spec.md`** — the `### SwiftUI → React prop map` table + every prop mention.
   The spec is the contract; it changes first. Re-lock on sign-off:
   `python3 scripts/spec_lock.py <name>` (keep `spec.md` + `spec.lock`
   git-tracked, `spec_tracked`).
2. **`<name>.tsx`** — the `<Name>Props` interface, the implementation, and the
   TSDoc (`@defaultValue`, `@example`).
3. **`<name>.test.tsx` + `<name>.e2e.spec.ts`** — update the prop names. This is
   a rename refactor (the contract changed in all files together), NOT editing
   tests to make impl pass. Staging any test file → a `Mutation-Probe:` commit
   trailer is required (`mutation_probe`).
4. **`<name>.stories.tsx`** — args / argTypes / controls.
5. **`index.ts`** — re-exports, if a TYPE name changed.

Then: `pnpm run check --stage pre-commit`, then `--stage pre-push`. Gates that
bite a rename: `shared_props_base`, `controlled_props`, `restricted_colors`,
`tsdoc_presence`, `story_sections`, `state_coverage`, `spec_validate`,
`spec_tracked`, `coverage_floor` (100% react lines).

### Step 6 — commit

Conventional Commits, scope = `<name>`:
`refactor(<name>): reactify public API · LQ-NNN` (use `feat` only if the API is
genuinely new surface, not a rename). Mutation-Probe trailer when any test file
is staged. `Co-Authored-By` per preamble §7. **Don't push.**

## Guardrails / anti-patterns

- Don't invent `onValueChange`; the triad callback here is `onChange`.
- Don't add a back-compat alias for a renamed prop (engine-v1, no shims).
- Don't touch another component, the shared rules of another control, or the
  engine (preamble §1).
- Don't change behaviour or visuals — this is naming/shape only. Parity is
  `/check-component`.
- Don't read raw SwiftUI docs into the session — doc-fetcher only (`no_raw_refs`).
- Don't edit a test to dodge a checker; a rename updates impl + test + story
  together, as one contract change.

## Done when

The public API mirrors the SwiftUI vocabulary in idiomatic React; the spec's
`### SwiftUI → React prop map` is current and re-locked; behaviour and visuals
are unchanged; every checker is green; committed (`refactor(<name>): … · LQ-NNN`)
and NOT pushed — the human owns the PR.
