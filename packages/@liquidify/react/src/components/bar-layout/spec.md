# BarLayout

## Purpose

Place opaque React content into reusable bar slots.

## Anatomy

No glass surface or engine lifecycle: this is a placement-only primitive.
Caller-supplied controls own their materials.

Root div; optional start/center/end and below-bar sidebar wrappers.
Ref forwards to the primary DOM element. Multiple-element composition rejects asChild.

### Native element ownership

ref, className, id, ARIA and supported native root events target the outer div. start/center/end/sidebar contain caller-owned nodes or render functions and keep their own native refs/events. These slots use physical left/center/right placement independently of inherited text direction; shell-level logical navigation geometry is a separate policy. No ordinary children API is advertised. A slot returning null leaves that slot unoccupied, and render callbacks receive the current layout controller or null outside a provider.

## Variants

shouldShrink defaults true; shouldGrow defaults false. Undefined and null slots render no content.

### SwiftUI mapping

SwiftUI toolbar placement inspires the slots. Arbitrary child controls retain their own event contracts.
Sources: https://developer.apple.com/documentation/swiftui/tabbarminimizebehavior/automatic,
https://developer.apple.com/documentation/swiftui/navigationsplitviewvisibility,
https://developer.apple.com/documentation/swiftui/glasseffectcontainer.

## States

Slot occupancy and measured side widths; no interaction state.
Consumer controls remain ordinary React content. Regions do not clone child elements.

## Sizes

No size axis. Geometry follows children; gap uses compact/regular/spacious spacing.
The adaptive shell also supports outer separation using the same spacing vocabulary.

## Interaction

Stateless. Native handlers and child refs are preserved. Render functions receive the surrounding layout controller or null when standalone.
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
| *(web-only, no direct SwiftUI analogue)* | `start / center / end / sidebar` | Web layout slots for caller-owned content, with no direct SwiftUI API equivalent. |
| *(web-only, no direct SwiftUI analogue)* | `shouldGrow / shouldShrink / gap` | CSS layout and token-spacing behavior. |
