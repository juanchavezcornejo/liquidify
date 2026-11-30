# CodeBlock

## Purpose

Display source with optional metadata, syntax tokens, actions and clipboard feedback.

## Anatomy

Text renders the source code, filename, primitive language labels and status. Button and Icon own the clipboard action presentation. Caller-provided rich labels retain their own typography. The source frame is the composition's only custom presentation.

This semantic composition owns no glass surface and makes no direct glass-engine lifecycle call. Composed controls or typography retain their own engine behavior. Its shared `ComposedProps` base supplies only `className` and the native element `ref`; it exposes no material, performance, tint or control-size axis.

Root frame, optional filename/language/action header, locally scrollable pre/code, copy control, optional footer.

## Variants

Plain source by default. Precomputed tokens are used only when their text exactly matches source. The optional Shiki adapter returns plain source for unknown languages.

### SwiftUI → React prop map

This is a composed component rather than direct SwiftUI API parity. The underlying Text, Button and Icon primitives retain their own documented contracts.

| SwiftUI init / modifier | React prop | Notes |
| --- | --- | --- |
| *(web-only, no direct SwiftUI analogue)* | `source / tokens / labels` | Source strings remain unchanged; optional tokens affect presentation only and labels localize feedback. |

Import `highlightCode` from `@liquidify/react/highlighting/shiki` in a server/build step. Shiki is an optional peer; ordinary UI imports do not load it.

## States

| From | Event | Next | Effect |
| --- | --- | --- | --- |
| idle, copied, failed | copy action | unchanged until result | copy the original source; supersede an earlier request |
| any | latest request succeeds | copied | announce localized success |
| any | latest request rejects | failed | announce localized failure |
| copied, failed | feedback timeout | idle | clear announcement |
| any | source changes | idle | invalidate earlier promises and timers |
| any | stale request resolves | unchanged | ignore stale feedback |
| any | unmount | unmounted | invalidate requests and clear timer |

source is copied unchanged. labels supplies copy, copied, copyFailed and code text. Clipboard rejection is announced through role=status. Status clears after two seconds or when source changes.

## Sizes

No control size axis. Content determines block size; responsive geometry is owned by the component.

At block widths up to 32rem, the copy action follows the full-width source region. Wider blocks keep the action beside the source while at least half the row remains available to source; longer labels move the action onto a following row. Copy labels wrap within the block, including unbroken strings, and alignment follows the interface direction. Source whitespace and independent horizontal scrolling are preserved.

## Interaction

source is copied unchanged. labels supplies copy, copied, copyFailed and code text. Clipboard rejection is announced through role=status. Status clears after two seconds or when source changes.

## Accessibility


### Consumer-owned text contract
filename or labels.code names the code region. Copying requires labels.copy, labels.copied and labels.copyFailed; showCopyButton=false does not require copy text.

Required strings and callback results are checked for nonblank text in every build and preserved verbatim. Missing required inputs throw TypeError; no user text or localization fallback is supplied. Technical strings, developer diagnostics and example content remain permitted.

Native semantics, labels and references are preserved. Caller content supplies meaningful text.
Keyboard users can reach local overflow and controls. Reduced motion is respected where transitions apply.

## Tokens

Local overflow, neutral surface, token-based source colors and keyboard focus outline.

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
