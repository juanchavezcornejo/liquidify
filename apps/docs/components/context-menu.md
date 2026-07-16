---
title: ContextMenu
ticket: LQ-727
status: draft
---

# ContextMenu

## Overview

ContextMenu — the anchored action menu of the `@liquidify/react` package
(LQ-721).

The web analogue of SwiftUI `.contextMenu` / UIKit
`UIContextMenuInteraction`: an **invisible wrapper** around arbitrary
`children` (the "source"). A long-press, right-click, or keyboard press
(`useLongPress`, `src/shared/long-press.tsx`) lifts and slightly scales the
source and blooms a glass menu of role-coded action rows anchored to it —
composing the shared `Popup` primitive for the panel (portal,
anchoring, dismissal, ARIA) and its own source-lift + `preview` swap on top.
An optional `preview` render-prop swaps the lifted source with a floating
preview while the menu is open. Tapping an item, tapping outside, or `Escape`
closes the menu and returns the source to rest.

<!--
  Stub page (Task B0.2 / LQ-747) — Overview only, lifted from the component's
  own TSDoc in `context-menu.tsx`. Fill in the remaining sections from
  `components/_template.md`: Props, Controlled/uncontrolled (if
  value-bearing), Composition recipe, Fidelity notes, Browser notes. Flip
  `status` to `stable` once this page is complete.
-->
