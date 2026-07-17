---
title: Label
ticket: LQ-734
status: draft
---

# Label

## Overview

Label — the icon + title pairing of `@liquidify/react`.

The web analogue of SwiftUI `Label` — a leading icon beside a title, the
canonical building block for menu rows, list items, and buttons. Renders
**no Liquid Glass material of its own**; the obligatory glass engine seam
(`useGlass`) is still called every render (ADR-0012 D3) but its props
are never applied — exactly like `Text`/`LabeledContent`.

<!--
  Stub page (Task B0.2 / LQ-747) — Overview only, lifted from the component's
  own TSDoc in `label.tsx`. Fill in the remaining sections from
  `components/_template.md`: Props, Controlled/uncontrolled (if
  value-bearing), Composition recipe, Fidelity notes, Browser notes. Flip
  `status` to `stable` once this page is complete.
-->
