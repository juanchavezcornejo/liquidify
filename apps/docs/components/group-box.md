---
title: GroupBox
ticket: LQ-742
status: draft
---

# GroupBox

## Overview

GroupBox — the opaque titled container of the `@liquidify/react` package.

The web analogue of SwiftUI `GroupBox` — a titled card that groups related
content ("Account", "Terms", "Storage") behind a single, visually-distinct
surface so a screen reads as sections rather than an undifferentiated list.
Unlike every tinted or glass-surfaced control in the catalog, and unlike
`LabeledContent`'s opt-in `translucent` variant, GroupBox paints an
**opaque grouped-background fill by default** — it is material-less in the
same sense as `Gauge`/`EmptyState` (no `lq-glass` surface ever
mounts) but, unique among the plain presentational family, it is never
transparent either: the fill hides the backdrop completely.

<!--
  Stub page (Task B0.2 / LQ-747) — Overview only, lifted from the component's
  own TSDoc in `group-box.tsx`. Fill in the remaining sections from
  `components/_template.md`: Props, Controlled/uncontrolled (if
  value-bearing), Composition recipe, Fidelity notes, Browser notes. Flip
  `status` to `stable` once this page is complete.
-->
