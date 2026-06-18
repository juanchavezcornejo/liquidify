---
description: Visual grade vs the authentic simulator render via visual-reviewer
---

## `/check-component <name>`

Invokes the **visual-reviewer** subagent to grade the rendered component against the
authentic demo-app render in `refs/sim/<name>/`.

### Preflight
- [ ] Liquidify shots rendered (`pnpm component:shots <name>` → `refs/out/<name>/`, or Playwright story shots).
- [ ] `refs/sim/<name>/` frames present (from `/capture-reference <name>`).

### Delegation
Compare each story/section × state × theme cell against its matching
`refs/sim/<name>/{light,dark}/…` frame. This is cross-engine **perceptual parity**
(geometry, token-colour, glass blur/refraction, motion timing) — **not** a byte
pixel-diff (ADR-0027). Judge per section/example; report nature + severity + a
one-line token-level fix.

### Post-condition
Grade notes appended to the PR; any major-severity parity gap flagged for the
human. NOTE: this is the **fidelity oracle**, separate from the automated
**regression gate** (committed Playwright baselines in `tests/__screenshots__/`).
