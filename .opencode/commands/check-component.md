---
description: Visual review via visual-reviewer subagent
---

## `/check-component <name>`

Invokes the **visual-reviewer** subagent to compare rendered component against Figma reference.

### Preflight
- [ ] Visual tests have produced screenshots in `test-results/visual/<name>/`
- [ ] Figma reference images available from figma-extractor

### Delegation
Compare each platform × viewport cell screenshot against its Figma reference. Report diffs.

### Post-condition
Review notes appended to the PR. Any major-severity diff flagged for human resolution.
