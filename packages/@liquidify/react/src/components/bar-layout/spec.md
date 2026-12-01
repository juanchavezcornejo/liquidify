# BarLayout

## Purpose

Place opaque React content into reusable bar slots.

## Anatomy

No glass surface or engine lifecycle: this is a placement-only primitive.
Caller-supplied controls own their materials.

Root div; optional start/center/end and below-bar sidebar wrappers.
Ref forwards to the primary DOM element. Multiple-element composition rejects asChild.

Import `@liquidify/react/bar-layout/styles.css` alongside the JavaScript subpath,
or import the aggregate `@liquidify/react/styles.css` once at the application root.
JavaScript imports do not load CSS automatically and remain usable in plain Node.

### Native element ownership

ref, className, id, ARIA and supported native root events target the outer div. start/center/end/sidebar contain caller-owned nodes or render functions and keep their own native refs/events. These slots use physical left/center/right placement independently of inherited text direction; shell-level logical navigation geometry is a separate policy. No ordinary children API is advertised. A slot returning null leaves that slot unoccupied, and render callbacks receive the current layout controller or null outside a provider.

## Variants

shouldShrink defaults true; shouldGrow defaults false. With a non-growing,
shrinkable center, equal side tracks reserve the larger measured side width,
capped at one third of the bar, before the center contracts. shouldGrow fills
the space between the side regions; shouldShrink=false retains intrinsic center
width even when content cannot fit. Undefined and null slots render no content.

### SwiftUI mapping

SwiftUI toolbar placement inspires the slots. Arbitrary child controls retain their own event contracts.
Related concept: https://developer.apple.com/documentation/swiftui/toolbaritemplacement.
Physical web slots do not implement SwiftUI semantic placement or toolbar overflow menus.

## States

Slot occupancy, measured side widths and side overflow; no interaction state.
Consumer controls remain ordinary React content. Regions do not clone child elements.
Ordinary native hidden values hide the layout without unmounting its children.
The hidden="until-found" state retains the browser's native content-visibility policy.

## Sizes

No size axis. Geometry follows children; gap uses compact/regular/spacious spacing.
The adaptive shell also supports outer separation using the same spacing vocabulary.

## Interaction

Stateless. Native handlers and child refs are preserved. Render functions receive the surrounding layout controller or null when standalone.
There is no value-bearing form API or owned activation callback. Child activation,
submission, validation and reset remain native to the caller's controls and form.
Oversized ordinary side content scrolls horizontally; hover/focus does not expand
an overflowing side track over the center. The surrounding AppBar may deliberately
allow declared expandable or morph regions to escape clipping; see the
[AppBar.ExpandableRegion](../expandable-bar-region/spec.md) and
[AppBar.MinimizableRegion](../minimizable-bar-region/spec.md) contracts.

## Accessibility

Preserve native landmarks, labels, refs, keyboard input, and form semantics.
Caller controls own accessible names, roles and keyboard interactions. Icon-only
controls must be named. BarLayout adds no animation, focus movement or toolbar role.
Application navigation owns route focus. Shell concealment and motion belong to
[AppBar](../app-bar/spec.md) and its composed regions.

## Tokens

Placement uses --lq-space-8, --lq-space-16 and --lq-space-24 for compact, regular
and spacious gaps. Internal measured widths track caller content and container
resizing. The primitive paints no material or text palette and owns no motion.
Caller controls and the containing shell own those styles and safe-area policy.

## Platforms

Web implementation: Chromium, WebKit, Firefox; compact/wide, RTL and reduced motion.
Root and subpath imports share context identity. Slot render functions receive
the nearest adaptive controller, or null when standalone; the controller's
scrolling and presentation contracts belong to the containing shell.

| Platform | sm | md | lg | xl | 2xl |
| --- | --- | --- | --- | --- | --- |
| macOS | geometry | geometry | geometry | geometry | geometry |
| iOS | geometry | geometry | geometry | geometry | geometry |
| iPadOS | geometry | geometry | geometry | geometry | geometry |

These are web platform-token modes at 640/768/1024/1280/1536px, not native-device parity.

## Acceptance criteria

- Standard defaults place caller content without requiring layout state.
- Child handlers, refs, controlled values and retained drafts remain caller-owned.
- Ordinary hiding preserves mounted children and restores their edited values when shown.
- Shrinkable layouts reserve side controls before reducing center width; oversized sides scroll.
- Public root/subpath types, explicit scoped CSS, SSR and browser geometry have regression checks.

## Out of scope

Router integration, application persistence, automatic overflow menus, shell
presentation state, native device parity, and package publication.

### SwiftUI → React prop map

This is a web-native layout primitive; the rows below document React composition, not direct SwiftUI API parity.

| SwiftUI init / modifier | React prop | Notes |
|---|---|---|
| *(web-only, no direct SwiftUI analogue)* | `start / center / end / sidebar` | Web layout slots for caller-owned content, with no direct SwiftUI API equivalent. |
| *(web-only, no direct SwiftUI analogue)* | `shouldGrow / shouldShrink / gap` | CSS layout and token-spacing behavior. |
