---
description: Fetch reference docs via the doc-fetcher subagent
---

## `/fetch-components-documentation <path>`

Invokes the **doc-fetcher** subagent to retrieve reference documentation.

### Preflight
- None. URL is provided as argument.

### Delegation
Fetch reference docs from the provided `<path>` (can be a component name for known URLs or a raw URL). Write combined reference to `tmp/refs/<component>.md`.

### Post-condition
Reference bundle exists at `tmp/refs/<component>.md`.
