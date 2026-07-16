---
title: Gauge
ticket: LQ-737
status: draft
---

# Gauge

## Overview

Gauge — the read-only value-within-a-range display of the `@liquidify/react` package.

The web analogue of SwiftUI `Gauge(value:label:)` across its
`linearCapacity` / `accessoryCircularCapacity` / `accessoryLinear` /
`accessoryCircular` `.gaugeStyle(_:)` members: a speedometer, a battery, a
load meter. Gauge is **pure display** — there is no gesture, no focus, no
edit affordance, and no controlled/uncontrolled duality; a single required
`value` prop is fully owned by the caller.

<!--
  Stub page (Task B0.2 / LQ-747) — Overview only, lifted from the component's
  own TSDoc in `gauge.tsx`. Fill in the remaining sections from
  `components/_template.md`: Props, Controlled/uncontrolled (if
  value-bearing), Composition recipe, Fidelity notes, Browser notes. Flip
  `status` to `stable` once this page is complete.
-->
