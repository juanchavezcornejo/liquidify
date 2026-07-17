---
title: LabeledContent
ticket: LQ-740
status: draft
---

# LabeledContent

## Overview

LabeledContent — the leading-label/trailing-value detail row of the
`@liquidify/react` package.

The web analogue of SwiftUI `LabeledContent` — the canonical "key: value"
line inside a settings screen or an info panel ("Version … 2.6.0",
"Wi-Fi … Liquid-5G"). Like `EmptyState` and `Gauge`, LabeledContent
renders **no Liquid Glass material of its own** — a static, glass-free
detail row. The obligatory glass engine seam (`useGlass`) is still
called every render (ADR-0012 D3) but its props are never applied.

<!--
  Stub page (Task B0.2 / LQ-747) — Overview only, lifted from the component's
  own TSDoc in `labeled-content.tsx`. Fill in the remaining sections from
  `components/_template.md`: Props, Controlled/uncontrolled (if
  value-bearing), Composition recipe, Fidelity notes, Browser notes. Flip
  `status` to `stable` once this page is complete.
-->
