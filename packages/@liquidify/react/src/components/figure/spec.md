# Figure

## Purpose

Associate supplied media with an optional visible caption.

## Anatomy

Plain string/number captions render Text as figcaption. Rich caption elements render inside native figcaption without an added typography wrapper. captionProps exposes only the narrow LabelProps typography seam. Explicit ARIA names take precedence over the generated caption association. Figure contains media but imposes no editorial width limit.

Plain captions default to primary footnote text with breakWord wrapping so long identifiers remain contained. Explicit captionProps values override those defaults, including secondary color or nowrap. Rich captions retain caller-owned typography and wrapping; captionProps does not restructure or restyle rich content.

This semantic composition owns no glass surface and makes no direct glass-engine lifecycle call. Composed controls or typography retain their own engine behavior. Its shared `ComposedProps` base supplies only `className` and the native element `ref`; it exposes no material, performance, tint or control-size axis.

Native figure and optional figcaption. Caption IDs are generated deterministically and the figure is labelled by its caption.

## Variants

Caption is optional. Media remains caller supplied.

### SwiftUI → React prop map

This is a composed component rather than direct SwiftUI API parity. The underlying Text, Button and Icon primitives retain their own documented contracts.

| SwiftUI init / modifier | React prop | Notes |
| --- | --- | --- |
| *(web-only, no direct SwiftUI analogue)* | `caption / children` | Supplied caption and media; native figure attributes and ref are preserved. |

## States

Native figure attributes, children and ref; no interaction state.

## Sizes

No control size axis. Content determines block size; responsive geometry is owned by the component.

## Interaction

Native figure attributes, children and ref; no interaction state.

## Accessibility

Native semantics, labels and references are preserved. Caller content supplies meaningful text.
The component adds no tab stops or keyboard shortcuts; native caller content retains its keyboard behavior.

## Tokens

Media scales within its available inline size. Caption typography and spacing use tokens.

## Platforms

Targets the library browser support range, including compact and wide layouts. The rows below are coverage targets rather than claims of completed native-device verification.

| Platform | sm | md | lg | xl | 2xl |
| --- | --- | --- | --- | --- | --- |
| macOS | reflow | reflow | reflow | reflow | reflow |
| iOS | reflow | reflow | reflow | reflow | reflow |
| iPadOS | reflow | reflow | reflow | reflow | reflow |

These labels describe web token modes, not native operating-system parity.

## Acceptance criteria

- Preserve supplied content, native semantics and references.
- Render during SSR and hydrate without browser-only work during render.
- Contain long content at narrow widths and honor text enlargement.
- Public root and subpath imports expose the same API without initializing syntax highlighting.

## Out of scope

Application routing, translations, persistence and branded assets. Additional product behavior belongs to callers.
