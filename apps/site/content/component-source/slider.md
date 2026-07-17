---
title: Slider
ticket: LQ-711
status: draft
---

# Slider

## Overview

Slider — the horizontal value selector of the `@liquidify/react` package.

The web analogue of SwiftUI `Slider(value:in:step:)`. Unlike the era-one
slider there is **no glass container box**: the root is a plain, focusable
`<div role="slider">` that draws a neutral groove rail, a `LiquidColor`-tinted
minimum-track fill, and a glass thumb. Only the **thumb** is glass — one
`GlassPrimitive material="clear"` lens wrapping an opaque white "coat" pill
whose opacity is `calc(1 - --lq-lens-progress)`, so the pill reads solid at
rest and reveals the magnifier mid-press. The thumb reuses Toggle's exact
pill + magnifier geometry (the shared `--lq-toggle-{thumb,lens}-*` values,
mirrored into `--lq-slider-{thumb,lens}-*`).

<!--
  Stub page (Task B0.2 / LQ-747) — Overview only, lifted from the component's
  own TSDoc in `slider.tsx`. Fill in the remaining sections from
  `components/_template.md`: Props, Controlled/uncontrolled (if
  value-bearing), Composition recipe, Fidelity notes, Browser notes. Flip
  `status` to `stable` once this page is complete.
-->
