---
description: Verify a component against rules, tests, and the reference via verification-guard
---

## `/fix <name>`

Conformance gate — confirms the component obeys the library's rules, its spec, and the visual reference.

### Steps
1. Run `pnpm run check --stage pre-push --strict` — all checkers, incl. ADR-0017/0018/0019/0020 + `state_coverage`.
2. Dispatch **visual-reviewer** (render vs `behavior.md` frames) and **verification-guard** (cross-model QA: spec integrity, test falsifiability, convention compliance).

### Post-condition
A findings report; each item fixed or annotated `won't-fix` with a pointer. Green `--strict` check + clean review = component done.
