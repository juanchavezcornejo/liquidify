---
description: Create a new Architecture Decision Record
---

## `/adr <title>`

Creates a new ADR under `docs/adr/`.

### Preflight
- [ ] The decision genuinely warrants an ADR — not a mechanical rule, not a trivial choice
- [ ] No existing ADR covers the same concern

### Delegation
Find the next available ADR number (highest `NNNN-` prefix in `docs/adr/` + 1), then create `docs/adr/NNNN-<kebab-title>.md` from the ADR template.

### Template
- **Title** — ADR-NNNN: <Title>
- **Status** — Proposed | Accepted | Deprecated | Superseded
- **Context** — Why this decision needed to be made
- **Decision** — What was decided
- **Consequences** — Trade-offs, costs, follow-up work
- **Supersedes** — (if applicable) ADR-XXXX

### Post-condition
ADR file exists. `docs/adr/README.md` index updated with new entry.
