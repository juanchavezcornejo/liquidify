---
title: SegmentedControl
ticket: LQ-712
status: draft
---

# SegmentedControl

## Overview

SegmentedControl — the single-select segmented control of the `@liquidify/react`
package.

The web analogue of SwiftUI `Picker(…).pickerStyle(.segmented)` /
`UISegmentedControl`, rendering Apple's Liquid Glass material via the CSS/SVG
glass engine (ADR-0009). The DOM root is a `<div role="radiogroup">` that *is*
the track and the `useGlass` surface — which follows the ambient `<Material>`
(material) and `<Backdrop>` (perf) like Button, with no `material` / `perf`
knob. Inside it sits the shared
`Thumb` indicator pill (a `material="clear"` GlassPrimitive wrapping a
white "coat" whose opacity is `calc(1 - --lq-lens-progress)`) and one
`role="radio"` segment per item.

<!--
  Stub page (Task B0.2 / LQ-747) — Overview only, lifted from the component's
  own TSDoc in `segmented-control.tsx`. Fill in the remaining sections from
  `components/_template.md`: Props, Controlled/uncontrolled (if
  value-bearing), Composition recipe, Fidelity notes, Browser notes. Flip
  `status` to `stable` once this page is complete.
-->
