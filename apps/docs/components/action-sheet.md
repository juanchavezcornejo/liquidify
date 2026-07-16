---
title: ActionSheet
ticket: LQ-729
status: draft
---

# ActionSheet

## Overview

ActionSheet — the anchored action menu of the `@liquidify/react` package
(LQ-729).

The web analogue of SwiftUI
`.confirmationDialog(_:isPresented:titleVisibility:)`: a short list of actions
in a floating glass panel anchored to its trigger, the iPad
`.confirmationDialog` form. It composes the shared `Popup` primitive
(portal, anchoring, dismissal, ARIA) and owns an optional header (shown
only when `titleVisibility="visible"`) and the role-coded action rows. Unlike
`Alert` there is **no full-screen overlay** — the page stays visible and
the sheet dismisses on an outside tap, `Escape`, any action, **or focus
leaving the menu** (APG menu keyboard pattern).

<!--
  Stub page (Task B0.2 / LQ-747) — Overview only, lifted from the component's
  own TSDoc in `action-sheet.tsx`. Fill in the remaining sections from
  `components/_template.md`: Props, Controlled/uncontrolled (if
  value-bearing), Composition recipe, Fidelity notes, Browser notes. Flip
  `status` to `stable` once this page is complete.
-->
