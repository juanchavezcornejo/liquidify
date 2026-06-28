# Regression corpus (`tests/regression/`) · bible §12.7

One file per fixed bug, **forever** — never deleted, only renamed if its target
moves. Each file reproduces an original defect and asserts it stays fixed, so the
bug can never silently return. This is the §12.7 mandate the assessment flagged
as undelivered (L15: "discipline with zero teeth").

## Protocol
- **Name:** `RG-<id>-<slug>.test.tsx` — `<id>` ties the file to the defect
  (here the assessment ledger item, e.g. `066` for L66).
- **Header backlink:** the file header **must** cite the originating
  `LQ-<ticket>` identifier (the ticket that documented/fixed the bug). Enforced
  by `scripts/checks/regression_corpus.py`.
- **Never delete.** Renames are allowed when the target moves.

## Running
The corpus runs inside the `@liquidify/react` Vitest job — its
`vitest.config.ts` `include` reaches this directory (mirroring the LQ-424
playground-harness precedent), so `pnpm -w turbo run test` exercises it.

## Current entries
| File | Guards | Ledger |
|------|--------|--------|
| `RG-066-slider-nan-aria` | Slider never renders `aria-valuenow="NaN"` | L66 |
| `RG-151-progress-nan-aria` | ProgressIndicator never renders `aria-valuenow="NaN"` | L151 |

> **L90 (frozen lens)** is not duplicated here: it is enforced at the component
> tier by each lens control's own `--lq-lens-x` rerender assertion (which needs
> that component's measurement scaffolding) and made mandatory across all lens
> controls by the `lens_output_asserted` gate (LQ-70B B1). Adding a standalone
> copy would couple a corpus seed to a component's internal track measurement.
