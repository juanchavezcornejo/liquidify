---
title: EmptyState
ticket: LQ-720
status: draft
---

# EmptyState

## Overview

EmptyState — the placeholder view of the `@liquidify/react` package.

The web analogue of SwiftUI `ContentUnavailableView`: a centred vertical
flex stack (icon → title → description → children) rendered in place of
content that genuinely cannot be displayed — an empty list, a network
error, a search with no matches. Unlike every other control in the catalog,
EmptyState renders **no glass material of its own** — it joins `Text`
as a plain presentational primitive: a fully transparent background the
diagonal test-stripes show straight through.

<!--
  Stub page (Task B0.2 / LQ-747) — Overview only, lifted from the component's
  own TSDoc in `empty-state.tsx`. Fill in the remaining sections from
  `components/_template.md`: Props, Controlled/uncontrolled (if
  value-bearing), Composition recipe, Fidelity notes, Browser notes. Flip
  `status` to `stable` once this page is complete.
-->
