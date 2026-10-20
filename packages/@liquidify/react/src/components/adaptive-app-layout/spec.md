# AdaptiveAppLayout

## Purpose

Adaptive shell with independently controlled bars and sidebar. Application navigation, selection, and form state remain caller-owned.

## Anatomy

Root div and skip link, one main scroll surface, optional top header, bottom footer, sidebar panel and replaceable toggle.
Ref forwards to the primary DOM element. Multiple-element composition rejects asChild.

## Variants

scrollBehavior: pinned (default), minimize, hide. Top and bottom override the shared policy.
`sidebarPresentation="inset"` (default) reserves space for the desktop sidebar;
`"overlay"` preserves the full page canvas underneath it. Both presentations
use the same responsive container boundary. `sidebarToggleLabels` localizes the
default toggle's show/hide labels without changing its behavior.

### SwiftUI mapping

Default bars stay expanded, following SwiftUI automatic tab-bar behavior on iOS/iPadOS. Sidebar visibility corresponds to NavigationSplitView visibility binding. Context-specific web breakpoint is 48rem, not an Apple device constant.
Sources: https://developer.apple.com/documentation/swiftui/tabbarminimizebehavior/automatic,
https://developer.apple.com/documentation/swiftui/navigationsplitviewvisibility,
https://developer.apple.com/documentation/swiftui/glasseffectcontainer.

### SwiftUI → React prop map

This is a web-native layout primitive; the rows below document React composition, not direct SwiftUI API parity.

| SwiftUI init / modifier | React prop | Notes |
|---|---|---|
| *(web-only, no direct SwiftUI analogue)* | `navigation / sidebar / topBar / bottomBar` | Web layout composition of navigation and independent bar slots. |
| *(web-only, no direct SwiftUI analogue)* | `contentInset` | Web scroll-container clearance; automatic measurement or caller-owned padding. |
| *(web-only, no direct SwiftUI analogue)* | `scrollBehavior / onPresentationChange` | Web scrolling policy and presentation requests, not a direct SwiftUI modifier. |

## States

expanded, minimized, hidden for each bar; independently open/closed sidebar.
Consumer controls remain ordinary React content. Regions do not clone child elements.

### Content clearance

`contentInset="automatic"` (default) reserves measured bar clearance and equal horizontal gutters. `contentInset="none"` delegates padding to the page while preserving scroll padding and desktop sidebar reservation. Read-only `--lq-layout-content-gutter`, `--lq-layout-top-inset`, and `--lq-layout-bottom-inset` expose layout geometry to descendants. Bar heights use layout measurements, so hiding a bar with a transform never shifts content. ResizeObserver refreshes clearance when controls wrap or bars resize.


## Sizes

No size axis. Geometry follows children; gap uses compact/regular/spacious spacing.
The adaptive shell also supports outer separation using the same spacing vocabulary.

## Interaction

Presentation triads: topBar/bottomBar state/defaultState/onStateChange and sidebarOpen/defaultSidebarOpen/onSidebarOpenChange. Requests notify once; controlled values remain authoritative. onPresentationChange observes committed transitions.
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
