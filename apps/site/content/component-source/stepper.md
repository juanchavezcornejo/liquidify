---
title: Stepper
ticket: LQ-713
status: draft
---

# Stepper

## Overview

Stepper — the discrete-step value control of the `@liquidify/react` package.

The web analogue of SwiftUI `Stepper(value:in:step:)`. A single horizontal
glass capsule (`GlassPrimitive material="regular"`) hosts two equal-width
segments (decrement `−` / increment `+`) split by a hairline divider. The
root is a focusable `<div role="spinbutton">` carrying the accessible value
attributes and keyboard handler. The capsule is the **only** glass element;
the root draws no glass of its own.

<!--
  Stub page (Task B0.2 / LQ-747) — Overview only, lifted from the component's
  own TSDoc in `stepper.tsx`. Fill in the remaining sections from
  `components/_template.md`: Props, Controlled/uncontrolled (if
  value-bearing), Composition recipe, Fidelity notes, Browser notes. Flip
  `status` to `stable` once this page is complete.
-->
