# Code

## Purpose

Inline source text with native code semantics and adaptive primary label color.

## Anatomy

Renders one Text as code with inherited typography and adaptive primary label color and monospaced font design. It adds no interactive behavior or extra tab stop.

This semantic composition owns no glass surface and makes no direct glass-engine lifecycle call. Composed controls or typography retain their own engine behavior. Its shared `ComposedProps` base supplies only `className` and the native element `ref`; it exposes no material, performance, tint or control-size axis.

Native code element. It preserves attributes, children and the HTMLElement ref.

## Variants

No variants. Wrapping is available without changing source text.

### SwiftUI → React prop map

This is a composed component rather than direct SwiftUI API parity. The underlying Text, Button and Icon primitives retain their own documented contracts.

| SwiftUI init / modifier | React prop | Notes |
| --- | --- | --- |
| *(web-only, no direct SwiftUI analogue)* | `children` | Literal inline source with native code attributes and ref. |

## States

Native attributes and children; no interaction state.

## Sizes

No control size axis. Content determines block size; responsive geometry is owned by the component.

## Interaction

Native attributes and children; no interaction state.

## Accessibility

Native semantics, labels and references are preserved. Caller content supplies meaningful text.
The component adds no tab stops or keyboard shortcuts; native caller content retains its keyboard behavior.

## Tokens

Inline typography uses inherited size and primary label foreground, a neutral token surface and rounded corners.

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
