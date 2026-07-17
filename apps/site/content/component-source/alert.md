---
title: Alert
ticket: LQ-730
status: draft
---

# Alert

## Overview

Alert — the modal alert dialog of the `@liquidify/react` package (LQ-730).

The web analogue of SwiftUI `.alert(_:isPresented:actions:message:)`: a
blocking, centered glass card that confirms an action, surfaces a short
message, or collects one small input. It composes the shared `Overlay`
scaffold (scrim, centering, focus trap, dismissal) with the `Modal`
dialog card (`role="dialog"`, aria auto-wiring) and fills the card slots —
a bold title (`Modal.Header`), an optional secondary message (`Modal.Body`),
an optional accessory slot (e.g. a text field), and a row of role-coded
action buttons (`Modal.Footer`).

<!--
  Stub page (Task B0.2 / LQ-747) — Overview only, lifted from the component's
  own TSDoc in `alert.tsx`. Fill in the remaining sections from
  `components/_template.md`: Props, Controlled/uncontrolled (if
  value-bearing), Composition recipe, Fidelity notes, Browser notes. Flip
  `status` to `stable` once this page is complete.
-->
