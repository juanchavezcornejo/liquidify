---
title: Text
ticket: LQ-728
status: draft
---

# Text

## Overview

Text — the typography primitive of the `@liquidify/react` package.

The web analogue of SwiftUI `Text` styled with `.font(_:)`, `.fontWeight(_:)`,
and `.foregroundStyle(_:)`: a polymorphic element that renders content on
Apple's Dynamic Type ramp. The primary axis is `TextProps.variant` — the
eleven `Font.TextStyle` ramps (`largeTitle … caption2`), each resolving a
`--lq-font-size-* / --lq-line-height-* / --lq-letter-spacing-*` token trio via
a `data-variant` selector. Orthogonal axes refine the render:
`TextProps.weight`, `TextProps.color`, `TextProps.tint`, and
`TextProps.italic`; `TextProps.as` chooses the rendered element so
the type carries the right HTML semantics.

<!--
  Stub page (Task B0.2 / LQ-747) — Overview only, lifted from the component's
  own TSDoc in `text.tsx`. Fill in the remaining sections from
  `components/_template.md`: Props, Controlled/uncontrolled (if
  value-bearing), Composition recipe, Fidelity notes, Browser notes. Flip
  `status` to `stable` once this page is complete.
-->
