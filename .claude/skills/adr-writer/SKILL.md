# adr-writer

## Purpose
Capture architectural decisions as append-only ADRs. An ADR is warranted when:
- The decision has lasting consequences (cost, performance, maintainability)
- Two or more viable alternatives exist
- A future reader would benefit from knowing *why* this path was chosen

## When NOT to write an ADR
- Mechanical choices (indentation, naming style — that's Biome's job)
- Trivial dependencies (a single-devDependency bump)
- Decisions covered by an existing ADR or bible section

## Template

```markdown
# ADR-NNNN: <Title>

**Status:** Proposed | Accepted | Deprecated | Superseded

## Context
<Why this decision needed to be made. What constraints applied, what alternatives were considered.>

## Decision
<What was chosen. Why this option over the alternatives.>

## Consequences
<What this decision makes easier, harder, or impossible. Follow-up work needed.>

## Supersedes
<ADR-XXXX (if applicable)>
```

## Guidelines
- Number sequentially from the highest existing `NNNN-` prefix in `docs/adr/`
- "Supersedes" links must use the full ADR filename, not just the number
- Status "Proposed" for first commit; promote to "Accepted" after the decision is implemented
- If an ADR is superseded, add a note at the top of the old ADR linking to the new one
- Never delete or edit past decisions — append a superseding ADR
