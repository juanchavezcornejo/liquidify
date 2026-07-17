---
title: TextField
ticket: LQ-716
status: draft
---

# TextField

## Overview

TextField — the glass text-input control of the `@liquidify/react` package.

The web analogue of SwiftUI `TextField` / `SecureField` with
`.textFieldStyle(.roundedBorder)`, rendering Apple's Liquid Glass material
via the CSS/SVG glass engine (ADR-0009). The DOM root is a wrapper div with
`data-component="text-field"` that is not interactive itself; it provides the
styling container. Inside it, a `GlassPrimitive material="regular"` field
shell wraps the native input or textarea element.

<!--
  Stub page (Task B0.2 / LQ-747) — Overview only, lifted from the component's
  own TSDoc in `text-field.tsx`. Fill in the remaining sections from
  `components/_template.md`: Props, Controlled/uncontrolled (if
  value-bearing), Composition recipe, Fidelity notes, Browser notes. Flip
  `status` to `stable` once this page is complete.
-->
