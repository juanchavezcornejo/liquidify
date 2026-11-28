# ADR-0028 — Internal `Text` and the `labelProps` typography seam

- **Status:** Accepted
- **Date:** 2026-06-28
- **Relates to:** [LQ-728] · component era · ADR-0003 (units & tokens), ADR-0016 (API surface), ADR-0021 (shared props base), ADR-0023 (control/presentational hierarchy), ADR-0005 (HIG authoritative); A21 (cascade-scoped token provider)

## Context

The catalog shipped a `Text` typography primitive (LQ-728): the SwiftUI `Text`
analogue rendering on Apple's Dynamic Type ramp, all geometry/colour resolved
from `var(--lq-*)` tokens via `data-*` selectors. Every other component, however,
still renders its label text as raw `{children}` / `{item.label}` inside a
bespoke CSS class (`.lq-stepper-label`, `.lq-toggle-btn-label`, …) that
re-declares font-size / line-height / colour per component. There was no shared
typographic authority and no per-instance way to restyle a label.

Two questions had to be settled before routing component text through `Text`:

1. **How does a consumer customise a component's label typography?** A21 made the
   *global / subtree* answer the cascade-scoped `LiquidTokenProvider` (override
   `--lq-font-size-body` and it flows into every `<Text variant="body">`), and
   rejected per-component **`style` / raw-CSS prop drilling** as a smell. But A21
   did not speak to a *structured, token-backed* per-instance seam — overriding
   one label's `variant`/`weight`/`color` without a provider. A survey of MUI
   (`slotProps`/`primaryTypographyProps`), Mantine (Styles API), Chakra
   (`recipes`/`textStyle`) and React Spectrum (slot context) showed every mature
   library offers exactly such a seam.

2. **Should a component literally nest `<Text>`, always?** MUI's Button
   deliberately does **not** wrap its label in `<Typography>` — it applies
   `typography.button` to the root — to avoid a nested font cascade and to keep a
   size ramp intact. The same hazard exists here: Button's font-size is
   size-driven on its root (`small`→callout, `regular`→body, `large`→title3), and
   TextField's text is a native `<input>` value that cannot contain a child node.

## Decision

**Components render their own label text through the `Text` primitive with
correct HIG defaults baked in, and expose a typed, token-backed `labelProps`
override seam — except the Table composition exception below, or where nesting
`Text` would break a size ramp or is structurally impossible. The latter cases
adopt the `Text` token ramp directly ("token parity").**

Three rules:

1. **Default + cascade (ready-to-use).** A text-bearing component renders
   `<Text variant=… weight=… color=…>` with the HIG-correct values for that
   control's label. Zero consumer effort; a `LiquidTokenProvider` override of the
   underlying tokens flows in automatically (A21).

2. **`labelProps` — the structured per-instance seam.** A component that renders
   an internal `Text` MAY expose
   `labelProps?: Pick<TextProps, "variant" | "weight" | "color" | "tint" |
   "tracking" | "transform" | "italic" | "lineHeight" | "wrap">`, spread **last**
   into that `Text` so an explicit consumer value wins over the computed default.
   Every key is a **closed, token-backed enum** resolving to `--lq-*` via
   `data-*`; there is **no raw `style`, no raw unit, no colour literal**. It is
   therefore *not* the `style`/CSS prop drilling A21 forbids — it is the same
   shape as the existing `<Button leadingIcon>` structured sub-component prop.
   `labelProps` excludes `as` / `className` / `children` / `ref` so it cannot
   restructure a component's anatomy, only retype it.

3. **Token parity — when not to nest.** Where wrapping the label in `<Text>`
   would pin a size ramp (Button) or is impossible (TextField's native input),
   the component instead renders on the **same `Text` token ramp** directly
   (the body/callout/title3 `--lq-font-size-*` / `--lq-line-height-*` /
   `--lq-letter-spacing-*` trio) and documents the parity in its `spec.md`. The
   consumer customisation path there is the token cascade + `className`, not
   `labelProps`.

**Table composition exception.** Table's independent column headers, captions,
cells, compact rows and actions accept caller-owned React content rather than
sharing one label. Explicit `Text` elements keep their typography. The optional
string title intentionally remains bold primary text; utility labels keep their
shared control defaults. Table therefore exposes no `labelProps`: slot content
provides the per-instance seam and the token cascade provides subtree defaults.
This is a documented composition exception, distinct from token parity; nesting
`Text` is supported and raw styling remains prohibited.

Supporting primitive changes:

- **`Text` gains `color="inherit"`** (emitting `data-color="inherit"` →
  `color: inherit`) so a `Text` nested inside a colour-bearing host (an accent
  picker trigger, a state-recoloured toggle-button label) inherits that host's
  colour instead of forcing a label-hierarchy colour.
- **A `TextLabel` double-wrap guard** (`shared/text-label.tsx`) wraps a
  `string | number` child in `<Text>` but passes any React element through
  unchanged — so a consumer who supplies their own `<Text>` / `<Icon>` is never
  re-wrapped, and no nested `.lq-text` cascade forms.
- **State colour moves to JS.** Where a label's colour was a CSS state arm
  (`[data-selected]`, linear-variant, disabled), the component now passes the
  computed `color` to `Text` and the CSS arm is deleted — because the child
  `Text`'s own `.lq-text[data-color]` (specificity 0,2,0) would otherwise block
  the parent's inherited colour.

## Consequences

- Components are correct by default and customisable per-instance without a
  provider, matching the idiom of every comparable React library — yet stay
  tokens-only (ADR-0003) because `labelProps` carries no raw CSS.
- `Text` becomes the single typographic authority for the catalog; a token
  override reaches every label through one cascade.
- Button and TextField do **not** render `Text`; their `spec.md` records that
  they consume the `Text` ramp tokens. "Implement Text everywhere" is satisfied
  by *typographic unification*, not by literally nesting the component where that
  would regress behaviour.
- `labelProps` is an additive prop on each adopting component; it does not change
  the declared base (`spec_impl_drift` unaffected) but does change `spec.md`
  anatomy, so each adopting component re-signs its `spec.lock`.

## Rejected alternatives

- **Token cascade only (no `labelProps`).** Purest A21, but a `LiquidTokenProvider`
  is disproportionate for restyling one label; every surveyed library ships a
  structured per-instance seam.
- **A free-form `style` / CSS escape hatch on each component.** Exactly the
  prop-drilling smell A21 rejects; reintroduces raw units/colours (ADR-0003).
- **Full React-Spectrum slot context.** A `TextSlotContext` feeding defaults to a
  consumer-passed `<Text>` child is the most powerful model, but requires
  context plumbing in `Text` and every component for a payoff the `labelProps`
  seam plus the `TextLabel` passthrough already cover. Over-engineered for a
  solo library.
- **Always nest `<Text>`, including Button.** Breaks Button's size-driven font
  ramp and risks a double font cascade (the MUI-Button anti-pattern); token
  parity avoids both.
