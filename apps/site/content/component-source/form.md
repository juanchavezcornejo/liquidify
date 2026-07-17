---
title: Form
ticket: LQ-743
status: draft
---

# Form

## Overview

Form / Section — the grouped-settings layout pair of the `@liquidify/react`
package.

The web analogue of SwiftUI `Form` (with `.formStyle(.grouped)`) and its
`Section` child: a vertical stack of titled, opaque row-group cards — the
"Profile" / "Preferences" shape of a settings screen. This one folder ships
**two distinct public components**, because their anatomies are genuinely
different (spec `## Anatomy`): `Form` owns the vertical `Section` stack, the
inter-section gap, and the optional grouped page fill; `Section` owns its own
opaque inset card, its header (above, headline/secondary)/footer (below,
caption/secondary) typography, and its auto-inserted internal row
separators. `Section` is exported standalone **and** re-attached as
`Form.Section` for call-site discoverability, mirroring the SwiftUI
`Form { Section("Profile") { … } }` composition.

<!--
  Stub page (Task B0.2 / LQ-747) — Overview only, lifted from the component's
  own TSDoc in `form.tsx`. Fill in the remaining sections from
  `components/_template.md`: Props, Controlled/uncontrolled (if
  value-bearing), Composition recipe, Fidelity notes, Browser notes. Flip
  `status` to `stable` once this page is complete.
-->
