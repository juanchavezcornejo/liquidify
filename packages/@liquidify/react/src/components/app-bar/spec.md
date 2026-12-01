# AppBar

## Purpose

Provide top or bottom placement and bar context for region composition.

## Anatomy

No glass surface or engine lifecycle: this is a placement-only primitive.
Caller-supplied controls own their materials.

Semantic header or footer containing BarLayout and a placement context provider.
Ref forwards to the primary DOM element. Multiple-element composition rejects asChild.

### Native element ownership

Top placement renders a native header and bottom placement a footer. ref, className, id, ARIA and native events target that landmark; they do not target BarLayout slots or child controls. Native style remains accepted by this component. AppBar owns the BarLayout child tree, so ordinary children and dangerouslySetInnerHTML are rejected. Use slots.start/center/end/sidebar for content; child controls own their own events. Gap inside slots takes precedence over the outer gap prop.

### Public component family

Public compound names are assembled by server-safe facades. Stateful implementations retain explicit client boundaries. Owned members are documented with their parent and are not independent page records. Serializable Server Component JSX is supported; callbacks and render functions remain client-owned.
Use AppBar.MinimizableRegion and AppBar.ExpandableRegion through the existing slots API or independently. The old region imports and package subpaths are removed; items arrays, state, refs, and focus contracts remain intact.

## Variants

placement is top or bottom. Center grows by default.

### SwiftUI mapping

SwiftUI toolbar placement informs the separate bars; no navigation or selection semantics are inferred.
Sources: https://developer.apple.com/documentation/swiftui/tabbarminimizebehavior/automatic,
https://developer.apple.com/documentation/swiftui/navigationsplitviewvisibility,
https://developer.apple.com/documentation/swiftui/glasseffectcontainer.

## States

No independent state; controller props can make the region inert.
Consumer controls remain ordinary React content. Regions do not clone child elements.

## Sizes

No size axis. Geometry follows children; gap uses compact/regular/spacious spacing.
The adaptive shell also supports outer separation using the same spacing vocabulary.

## Interaction

Stateless composition. Receives controller getBarProps or caller DOM props. Never forwards policy configuration as DOM attributes.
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
| *(web-only, no direct SwiftUI analogue)* | `placement` | Web header/footer placement context; toolbar placement is conceptual inspiration. |
| *(web-only, no direct SwiftUI analogue)* | `slots / gap` | Opaque React content and token spacing delegated to BarLayout. |
