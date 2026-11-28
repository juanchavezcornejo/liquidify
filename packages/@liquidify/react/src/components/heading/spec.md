# Heading

## Purpose

Compose responsive document headings from Text while keeping semantics independent of visual treatment.

## Anatomy

This semantic composition owns no glass surface and makes no direct glass-engine lifecycle call. Composed controls or typography retain their own engine behavior. Its shared `ComposedProps` base supplies only `className` and the native element `ref`; it exposes no material, performance, tint or control-size axis.

A native h1 through h6 rendered by Text; its heading ref and native attributes are preserved. `variant` selects Text's responsiveStyle recipe. Text owns typography and CSS breakpoints; Heading owns only semantic defaults and containment.

`children` role: `content`. Caller-owned native heading content is rendered as-is through Text.

## Variants

as chooses semantics. variant chooses title, section, subsection, hero or display appearance. Default variant follows the semantic level.

### SwiftUI → React prop map

This is a composed component rather than direct SwiftUI API parity. The underlying Text, Button and Icon primitives retain their own documented contracts.

| SwiftUI init / modifier | React prop | Notes |
| --- | --- | --- |
| *(web-only, no direct SwiftUI analogue)* | `as / variant / children` | Native heading level and visual treatment are independent. |

## States

No interaction state. Heading hierarchy is caller owned.

## Sizes

No control size axis. Content determines block size; responsive geometry is owned by the component.

## Interaction

No interaction state. Heading hierarchy is caller owned.

## Accessibility

Native semantics, labels and references are preserved. Caller content supplies meaningful text.
The component adds no tab stops or keyboard shortcuts; native caller content retains its keyboard behavior.

## Tokens

Responsive font sizes, weights and line heights use the existing public text tokens.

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
