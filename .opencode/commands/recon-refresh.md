---
description: Refresh reconnaissance signatures for doc-fetcher
---

## `/recon-refresh`

Refreshes the `docs/_recon/parser_config.generated.json` signatures used by the step 2a reconnaissance check.

### Preflight
- None. Run on demand or once per sprint.

### Delegation
For each source page listed in the doc-fetcher's config, fetch the current DOM, compute its `dom_signature`, and update `docs/_recon/parser_config.generated.json`. Flag any page whose signature changed.

### Post-condition
Recon config updated. Changed pages are reported for human review.
