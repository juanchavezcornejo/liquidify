---
title: DisclosureGroup
ticket: LQ-741
status: draft
---

# DisclosureGroup

## Overview

DisclosureGroup — the show/hide header + content pair of the
`@liquidify/react` package.

The web analogue of SwiftUI `DisclosureGroup(titleKey:isExpanded:content:)`:
a single tappable header (a label + a trailing chevron) that toggles the
visibility of arbitrary content beneath it. Unlike
`Sheet`/`Alert`/`ContextMenu` (LQ-721's Overlay-backed presentation
surfaces), DisclosureGroup is a plain **inline, interactive control** — no
scrim, no portal, no focus trap; the header is a real `<button>` in normal
document flow and the revealed content simply grows/shrinks the surrounding
layout. Its boolean state follows the same **presentation triad** shape as
those surfaces (`expanded`/`defaultExpanded`/`onExpandedChange`, mirroring
`open`/`defaultOpen`/`onOpenChange`) rather than a value-bearing control's
`checked`/`onChange` shape (ADR-0015). The header button is an internal
interactive element — DisclosureGroup exposes NO public click-level prop
(charter `docs/api-conventions.md` §1 rule 5); `onExpandedChange` is the
sole semantic callback.

<!--
  Stub page (Task B0.2 / LQ-747) — Overview only, lifted from the component's
  own TSDoc in `disclosure-group.tsx`. Fill in the remaining sections from
  `components/_template.md`: Props, Controlled/uncontrolled (if
  value-bearing), Composition recipe, Fidelity notes, Browser notes. Flip
  `status` to `stable` once this page is complete.
-->
