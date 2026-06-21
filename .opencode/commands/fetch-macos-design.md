---
description: Extract macOS design tokens via figma-extractor
---

## `/fetch-macos-design <name>`

> **DORMANT (ADR-0027)** — Figma values already extracted; the authentic demo-app
> simulator render is the reference now (`/capture-reference`). Do not re-run.

Invokes the **figma-extractor** subagent to extract macOS design values.

### Preflight
- [ ] Figma node ID known (from component's Notion ticket or spec)

### Delegation
Extract values from Figma for the macOS platform variant. Write to `tmp/refs/<name>-figma.json`.

### Post-condition
Figma extraction JSON exists for the component's macOS variant.
