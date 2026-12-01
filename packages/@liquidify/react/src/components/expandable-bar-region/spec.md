# AppBar.ExpandableRegion

## Purpose

Reveal arbitrary bar controls without imposing their action behavior.

## Anatomy

GlassEffectContainer with stable keyed trigger and persistent item content.
Changing side reorders the same keyed siblings; item IDs, child nodes, local state and selection remain stable.
Ref forwards to the primary DOM element. Multiple-element composition rejects asChild.

### State, action labels and native element ownership

The accepted `open/defaultOpen` pair remains compatible: supplied open wins, including false, and defaultOpen seeds uncontrolled state once. Callbacks are optional requests; a controlled readonly region remains valid. Keep the selected mode stable after mount. Existing exclusive state contracts on navigation containers and Table remain separate.

`actionLabels={{ expand, close }}` supplies complete accessible action names verbatim; it does not alter the visible label or infer a language. Localized callers should supply both complete names, preserving spelling/case/proper names. When omitted, the legacy English `Expand`/`Close` plus lowercased label naming remains unchanged for compatibility. A custom trigger may still override aria-label after spreading the supplied props.

The native root `div` (GlassEffectContainer) receives ref, className and supported native attributes, including id and ARIA. Raw `style` is rejected by the public type and filtered at runtime; use className and token-backed CSS. Its role defaults to group, and its default accessible name is label; explicit root naming remains authoritative. Root events remain on this wrapper: the internal focus/blur/Escape handling composes caller handlers, while a custom trigger's supplied ref/press/ARIA target its Button. Item controls retain their own attributes/events. The component owns the content ID and trigger aria-controls relation; root naming does not implicitly rename arbitrary child controls.

### Public component family

Public compound names are assembled by server-safe facades. Stateful implementations retain explicit client boundaries. Owned members are documented with their parent and are not independent page records. Serializable Server Component JSX is supported; callbacks and render functions remain client-owned.
Use AppBar.MinimizableRegion and AppBar.ExpandableRegion through the existing slots API or independently. The old region imports and package subpaths are removed; items arrays, state, refs, and focus contracts remain intact.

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

Trigger toggles; Escape requests close unless consumed or closeOnEscape=false. Item renderers receive open, close and toggle. Child presses never implicitly close. onCloseAutoFocus runs before component-driven focus restoration and can cancel it or choose a connected destination.
The composing region owns close recovery; shared morph-item geometry recovery remains enabled while open.
Closing after focus has moved outside does not reclaim it.
Shared useControllableState governs presentation triads. No value-bearing form API.
Callbacks are requests, not animation-completion events. Child activation is independent.

## Accessibility


### Consumer-owned text contract
Both actionLabels.expand and actionLabels.close are required complete names. The component never prefixes or lowercases the visible label.

Required strings and callback results are checked for nonblank text in every build and preserved verbatim. Missing required inputs throw TypeError; no user text or localization fallback is supplied. Technical strings, developer diagnostics and example content remain permitted.

Preserve native landmarks, labels, refs, keyboard input, and form semantics.
Inert morph items remain mounted but cannot receive interaction. Layout-driven concealment
hands focus to visible content when required; application navigation owns route focus.
Reduced motion snaps the existing morph engine. Icon-only custom triggers must be named.

## Tokens

Placement uses spacing and safe-area tokens; the existing glass engine owns material.
Layout theme uses label/accent tokens and Canvas. Application content styling stays outside
these primitives. The React aggregate stylesheet imports `@liquidify/motion/morph.css`; JavaScript entries remain directly server-importable.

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
