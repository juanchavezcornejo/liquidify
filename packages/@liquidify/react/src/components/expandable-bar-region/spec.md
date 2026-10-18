# ExpandableBarRegion

## Purpose

Reveal arbitrary bar controls without imposing their action behavior.

## Anatomy

GlassMorphGroup with stable trigger and persistent item content.
Ref forwards to the primary DOM element. Multiple-element composition rejects asChild.

## Variants

side top/bottom (default bottom); arrangement stack/row (default stack); animated defaults true.

### SwiftUI mapping

SwiftUI GlassEffectContainer and matched glass geometry inspire rendering. Action dismissal is an application policy, not a claimed native default.
Sources: https://developer.apple.com/documentation/swiftui/tabbarminimizebehavior/automatic,
https://developer.apple.com/documentation/swiftui/navigationsplitviewvisibility,
https://developer.apple.com/documentation/swiftui/glasseffectcontainer.

## States

open/defaultOpen/onOpenChange presentation triad; default closed.
Consumer controls remain ordinary React content. Regions do not clone child elements.

## Sizes

No size axis. Geometry follows children; gap uses compact/regular/spacious spacing.
The adaptive shell also supports outer separation using the same spacing vocabulary.

## Interaction

Trigger toggles; Escape requests close unless consumed or closeOnEscape=false. Item renderers receive open, close and toggle. Child presses never implicitly close. onCloseAutoFocus can cancel focus restoration.
Shared useControllableState governs presentation triads. No value-bearing form API.
Callbacks are requests, not animation-completion events. Child activation is independent.

## Accessibility

Preserve native landmarks, labels, refs, keyboard input, and form semantics.
Inert morph items remain mounted but cannot receive interaction. Layout-driven concealment
hands focus to visible content when required; application navigation owns route focus.
Reduced motion snaps the existing morph engine. Icon-only custom triggers must be named.

## Tokens

Placement uses spacing and safe-area tokens; the existing glass engine owns material.
Layout theme uses label/accent tokens and Canvas. Application content styling stays outside
these primitives. Motion imports @liquidify/motion/morph.css.

## Platforms

Web implementation: Chromium, WebKit, Firefox; compact/wide, RTL and reduced motion.
A headless controller accepts one stable HTMLElement scroll ref, not window scrolling.
Root and subpath imports share context identity while instances retain separate state.

| Platform | sm | md | lg | xl | 2xl |
| --- | --- | --- | --- | --- | --- |
| macOS | geometry | geometry | geometry | geometry | geometry |
| iOS | geometry | geometry | geometry | geometry | geometry |
| iPadOS | geometry | geometry | geometry | geometry | geometry |

These are web platform-token modes at 640/768/1024/1280/1536px, not native-device parity.

## Acceptance criteria

- Standard defaults work without caller state; controlled requests never mutate their props.
- Independent bars, regions, child handlers, and retained drafts remain independent.
- Public root/subpath types, CSS composition, SSR and browser behavior are verified.

## Out of scope

Router integration, application persistence, window scrolling, virtualizer adapters,
three-column split views, native device parity, and package publication.

### SwiftUI → React prop map

This is a web-native layout primitive; the rows below document React composition, not direct SwiftUI API parity.

| SwiftUI init / modifier | React prop | Notes |
|---|---|---|
| *(web-only, no direct SwiftUI analogue)* | `items / trigger` | Web disclosure composition of caller-owned controls and an accessible trigger. |
| *(web-only, no direct SwiftUI analogue)* | `open / defaultOpen / onOpenChange` | Controlled or uncontrolled web disclosure state. |
| *(web-only, no direct SwiftUI analogue)* | `side / arrangement` | Web placement and arrangement of disclosed controls. |
