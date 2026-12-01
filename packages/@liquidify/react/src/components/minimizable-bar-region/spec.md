# AppBar.MinimizableRegion

## Purpose

Explicitly opt registered surfaces into compact presentation while retaining their React state.

## Anatomy

GlassEffectContainer, persistent item wrappers, and a replaceable compact Button.
Ref forwards to the primary DOM element. Multiple-element composition rejects asChild.

### State and native element ownership

The accepted `minimized/defaultMinimized` pair remains compatible: supplied minimized wins and defaultMinimized seeds local uncontrolled state once. Either explicitly supplied state prop selects local state instead of following a containing bar. Callbacks remain optional requests; controlled readonly use remains valid. Keep controlled/uncontrolled mode stable after mount.

The public ref and className target the root GlassEffectContainer `div`, not the compact Button or an item. This curated API does not advertise universal native id, ARIA or DOM-event passthrough. expandLabel names the compact trigger; compactLabel supplies independent visible text. A custom trigger must forward the supplied Button props, press handler and ref, and may override its own accessible label. Each item's content owns its own native attributes/events. The component owns the expanded-region ID, trigger controls relation and retained morph wrappers.

### Public component family

Public compound names are assembled by server-safe facades. Stateful implementations retain explicit client boundaries. Owned members are documented with their parent and are not independent page records. Serializable Server Component JSX is supported; callbacks and render functions remain client-owned.
Use AppBar.MinimizableRegion and AppBar.ExpandableRegion through the existing slots API or independently. The old region imports and package subpaths are removed; items arrays, state, refs, and focus contracts remain intact.

## Variants

mode layout (default) follows its containing bar; independent mode owns minimized/defaultMinimized/onMinimizedChange. Outside a layout it is independent. Explicit minimized/defaultMinimized props select independent state; placement can target a headless top or bottom bar.

### SwiftUI mapping

Inspired by recoverable SwiftUI tab minimization. This general control-region compaction is a web composition, not a native toolbar reproduction.
Sources: https://developer.apple.com/documentation/swiftui/tabbarminimizebehavior/automatic,
https://developer.apple.com/documentation/swiftui/navigationsplitviewvisibility,
https://developer.apple.com/documentation/swiftui/glasseffectcontainer.

## States

Expanded and minimized. Empty regions remain expanded and do not register.
Consumer controls remain ordinary React content. Regions do not clone child elements.

## Sizes

No size axis. Geometry follows children; gap uses compact/regular/spacious spacing.
The adaptive shell also supports outer separation using the same spacing vocabulary.
With grow=false, the region reserves its measured expanded width. Enabling grow
releases that width reservation, including while minimized, and permits the existing
growing layout to fit its host. Expanded height continues to follow measured content.

## Interaction

Compact trigger requests expansion. Independent mode expands only itself; layout mode requests its containing bar. onExpandAutoFocus can cancel the default selected/first-control focus handoff.
Expansion focus intent belongs to the exact focused trigger that made the request.
Leaving that trigger while it remains visible, replacing it, or unmounting cancels
the intent; returning without a fresh activation does not revive it. A delayed
commit preserves connected outside focus. Concealing the compact trigger during
the expansion commit does not cancel its own handoff. The region, rather than the
compact morph item's fallback, owns expansion focus and consumer cancellation.
Native details summaries are eligible without an author-supplied tabindex;
concealed detail content stays excluded. Explicit interactive summary labels keep
their existing control priority, with the native summary available as a fallback.
Shared useControllableState governs presentation triads. No value-bearing form API.
Callbacks are requests, not animation-completion events. Child activation is independent.

## Accessibility

Preserve native landmarks, labels, refs, keyboard input, and form semantics.
Inert morph items remain mounted but cannot receive interaction. Layout-driven concealment
hands focus to visible content when required; application navigation owns route focus.
Reduced motion snaps the existing morph engine. Icon-only custom triggers must be named.
Retained required fields still participate in native form validation. Applications
can handle invalid events on their native form, reveal the region, and focus the
first invalid retained field after the expansion commits. Restoration never
disables validation, resubmits the form, or commits caller data automatically.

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
| *(web-only, no direct SwiftUI analogue)* | `items / trigger` | Web morph-region composition with caller-owned controls. |
| *(web-only, no direct SwiftUI analogue)* | `minimized / defaultMinimized / onMinimizedChange` | Controlled or uncontrolled web presentation state. |
| *(web-only, no direct SwiftUI analogue)* | `mode / placement` | Follow containing bar context or own an independent web presentation policy. |
