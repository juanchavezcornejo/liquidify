---
title: Picker
ticket: LQ-723
status: draft
---

# Picker

## Overview

Picker — the multi-style value-selection control of the `@liquidify/react`
package.

The web analogue of SwiftUI `Picker(…)` with its three `pickerStyle`
variants: `menu`, `wheel`, and `segmented`.
Renders Apple's Liquid Glass material via the CSS/SVG glass engine
(ADR-0009). The glass material appears on the floating popover panel
(`menu` style) and on the sliding selection pill
(`segmented` style) and the center selection band (`wheel` style).
Container bodies and rows are not glass.

<!--
  Stub page (Task B0.2 / LQ-747) — Overview only, lifted from the component's
  own TSDoc in `picker.tsx`. Fill in the remaining sections from
  `components/_template.md`: Props, Controlled/uncontrolled (if
  value-bearing), Composition recipe, Fidelity notes, Browser notes. Flip
  `status` to `stable` once this page is complete.
-->
