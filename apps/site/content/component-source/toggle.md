---
title: Toggle
ticket: LQ-710
status: draft
---

# Toggle

## Overview

Toggle — the binary on/off switch of the `@liquidify/react` package.

The web analogue of SwiftUI `Toggle(isOn:)` with `.toggleStyle(.switch)`,
rendering Apple's Liquid Glass material via the CSS/SVG glass engine
(ADR-0009). The DOM root is a native `<button role="switch">` that *is* the
track; it contains one `GlassPrimitive material="clear"` thumb whose opaque
white "coat" fades as the liquid-lens progress rises,
so on flip the knob floods into a pill glass magnifier, slides to the far
side, and contracts back opaque — the signature switch motion lifted verbatim
from the engine-v2 bench (LQ-514) and tokenised for production.

<!--
  Stub page (Task B0.2 / LQ-747) — Overview only, lifted from the component's
  own TSDoc in `toggle.tsx`. Fill in the remaining sections from
  `components/_template.md`: Props, Controlled/uncontrolled (if
  value-bearing), Composition recipe, Fidelity notes, Browser notes. Flip
  `status` to `stable` once this page is complete.
-->
