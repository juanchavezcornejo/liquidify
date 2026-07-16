---
title: ShareLink
ticket: LQ-731
status: draft
---

# ShareLink

## Overview

ShareLink — the system-share action surface of `@liquidify/react`.

A **presentational** specialisation of `Link`: it composes a glass
`Link` (variant / size / tint / disabled all delegated, so it inherits
the four-layer glass engine and `--lq-*` tokens unchanged — ADR-0003/0009)
and adds one behaviour — invoking the platform share sheet via the Web Share
API (`navigator.share`). Because a share has no destination, the composed Link
is rendered in its action shape (no `href`), so it is a native `<button>`.
ShareLink never uses Link's inline (Text) surface.

<!--
  Stub page (Task B0.2 / LQ-747) — Overview only, lifted from the component's
  own TSDoc in `share-link.tsx`. Fill in the remaining sections from
  `components/_template.md`: Props, Controlled/uncontrolled (if
  value-bearing), Composition recipe, Fidelity notes, Browser notes. Flip
  `status` to `stable` once this page is complete.
-->
