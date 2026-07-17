---
title: Link
ticket: LQ-739
status: draft
---

# Link

## Overview

Link — the navigation/action surface of `@liquidify/react`, and the shared
base `ShareLink` specialises.

The web analogue of SwiftUI `Link(_:destination:)`. Its variant selects the *surface* (exactly as SwiftUI's
`buttonStyle` does); the *root element* follows semantics — an `<a>` when it
navigates, a native `<button>` when it acts. `LinkProps` is a **discriminated
union on `href`** (charter `docs/api-conventions.md` §4 rule 3): `LinkNavigationProps` (an `<a>`, navigates) vs `LinkActionProps` (a
`<button>`, acts) — `ref`, the `onClick` event type, and the anchor-only
`target` all follow that discriminant.

<!--
  Stub page (Task B0.2 / LQ-747) — Overview only, lifted from the component's
  own TSDoc in `link.tsx`. Fill in the remaining sections from
  `components/_template.md`: Props, Controlled/uncontrolled (if
  value-bearing), Composition recipe, Fidelity notes, Browser notes. Flip
  `status` to `stable` once this page is complete.
-->
