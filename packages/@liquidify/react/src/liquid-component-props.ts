/**
 * The shared prop base every `@liquidify/react` control extends.
 *
 * Button established the surface by example (ADR-0016); this module promotes
 * that surface to a named, reusable base so a control declares only its own
 * behavioural props and inherits the common axes — overridable glass surface
 * (`className`), Slot composition (`asChild`), the rendered-element `ref`, the
 * canonical `size` scale, the system-accent `tint`, and the engine resolution
 * chain (`material` / `perf`). Keeping these on one base means a consumer can
 * scope, override, tint, and reach *every* control without per-component docs.
 *
 * @remarks
 * The four glass-surface props (`className`, `material`, `perf`, `ref`) are the
 * contract `shared_props_base` (pre-commit, ADR-0016) asserts on every
 * `<Name>Props`. A component satisfies that checker by `extends`-ing this base.
 *
 * @see ADR-0016 — Public component API surface
 * @see ADR-0018 — Size scale
 * @see ADR-0004 — Glass engine styling (`--lq-*` overrides via `className`)
 * @see ADR-0006 / ADR-0007 — engine perf + surface contract (`material`/`perf`)
 */
import type { GlassMaterial, GlassPerf } from "@liquidify/glass"
import type { Ref } from "react"
import type { Size } from "./sizing"

/**
 * The system-accent palette a control can adopt via its {@link LiquidComponentProps.tint}
 * prop — the web analogue of SwiftUI's `.tint(_:)` modifier.
 *
 * This is a colour axis **orthogonal to a component's visual `variant`**: a
 * primary, tinted, or plain Button can each carry any of these accents. The
 * reference recordings confirm the tint axis is present on every control,
 * distinct from variant. `accent` is the system default (the platform's
 * `--lq-color-accent`, systemBlue today); the named entries map to Apple's
 * system colours, resolved by the CSS layer via `data-tint` attribute selectors
 * (tokens-only, ADR-0003 — no raw colour in source).
 *
 * @remarks Ordered with `accent` first so the default reads first in tooling.
 */
export const LIQUID_TINTS = [
  "accent",
  "blue",
  "brown",
  "gray",
  "green",
  "indigo",
  "mint",
  "orange",
  "pink",
  "purple",
  "red",
  "teal",
  "yellow",
] as const

/**
 * A single value from the system-accent {@link LIQUID_TINTS} vocabulary.
 *
 * Components narrow this to the subset they support, or expose the full set.
 */
export type LiquidTint = (typeof LIQUID_TINTS)[number]

/**
 * The thirteen Apple system colours — the ONLY accents a `@liquidify/react`
 * control may adopt via its `tint` prop (the web analogue of SwiftUI's
 * `.tint(_:)` modifier, narrowed to the documented palette).
 *
 * This is the **restricted** tint vocabulary the new control-props hierarchy
 * ({@link LiquidBaseProps}) exposes — distinct from the legacy {@link LIQUID_TINTS}
 * set, which additionally carried `accent` (the platform default). A control
 * names its accent explicitly from this list; there is no implicit "system
 * accent" passthrough, so the rendered colour is always one of these thirteen.
 * Values resolve via `data-tint` attribute selectors in the CSS layer
 * (tokens-only, ADR-0003 — no raw colour in source).
 *
 * @remarks `cyan` is new here relative to {@link LIQUID_TINTS}; `accent` is
 * intentionally absent (a control must pick a concrete system colour).
 */
export const LIQUID_COLORS = [
  "red",
  "orange",
  "yellow",
  "green",
  "mint",
  "teal",
  "cyan",
  "blue",
  "indigo",
  "purple",
  "pink",
  "brown",
  "gray",
] as const

/**
 * A single value from the restricted system-colour {@link LIQUID_COLORS}
 * vocabulary — the accent a control draws from.
 */
export type LiquidColor = (typeof LIQUID_COLORS)[number]

/**
 * The identity + composition base shared by **every** `@liquidify/react`
 * component, control or presentational surface alike.
 *
 * It carries only the truly universal axes: the overridable glass-surface
 * `className`, the rendered-element `ref`, and Slot composition (`asChild`). It
 * deliberately omits `material`, `perf`, `size`, AND `tint`: those belong to the
 * more specific bases below, so a control can never expose a glass-material knob
 * — nor inherit a `tint` axis it does not want — simply by extending the common
 * base.
 *
 * @see {@link ControlProps} — interactive controls, tint-free (no material / no size)
 * @see {@link TintableControlProps} — controls that adopt the system accent (`tint`)
 * @see {@link SizedControlProps} — controls with a size axis
 * @see {@link PresentationalProps} — surfaces that set material (and may be tinted)
 */
export interface LiquidBaseProps {
  /**
   * Optional additional CSS class merged into the glass surface class. The
   * supported per-instance customisation seam: override any `--lq-*` custom
   * property from this class's CSS — the token cascade the engine reads
   * (ADR-0004). No raw inline style is involved, so this stays ADR-0003 clean.
   */
  readonly className?: string

  /**
   * Forwarded ref to the rendered element — the component's native root, or the
   * merged child element when {@link LiquidBaseProps.asChild} is set.
   */
  readonly ref?: Ref<HTMLElement>

  /**
   * Radix-style Slot composition (D4, §06). When `true`, the component merges
   * its glass surface (class, `data-*`, handlers, ref) onto its single element
   * child instead of rendering its own root, so a control can become a link or
   * wrap another library's element while keeping the glass look. The consumer
   * owns the merged element's semantics in this mode.
   *
   * @defaultValue `false`
   */
  readonly asChild?: boolean
}

/**
 * The base for an **interactive control** (Toggle, Slider, Segmented, …).
 *
 * A control extends this (or {@link SizedControlProps}) and adds its own
 * behavioural props (`checked`, `onClick`, `value`, …). A control may NOT set
 * the glass `material` or `perf`: its surface material is a fixed engine detail
 * the component owns, not a consumer knob — only {@link PresentationalProps}
 * surfaces expose `material`. This base is **tint-free**: a control that adopts
 * the system accent extends {@link TintableControlProps} instead, so a neutral
 * control (e.g. Segmented's indicator) is tint-free by construction rather than
 * via `Omit<…, "tint">`. A control without a size axis extends this directly;
 * one with a size axis extends {@link SizedControlProps}.
 */
export interface ControlProps extends LiquidBaseProps {}

/**
 * The base for an interactive control that **adopts the system accent** via
 * `tint` (Toggle, Slider, Button) — the web analogue of SwiftUI's `.tint(_:)`.
 *
 * `tint` lives here, NOT on {@link LiquidBaseProps}, so it is opt-in: a control
 * that is never tinted extends {@link ControlProps} / {@link SizedControlProps}
 * and simply does not carry the axis (no `Omit` needed). A tintable+sized
 * control (Button) extends both `SizedControlProps` and this.
 */
export interface TintableControlProps extends ControlProps {
  /**
   * System-accent of the control — drawn from the RESTRICTED {@link LIQUID_COLORS}
   * palette (the thirteen Apple system colours). **Orthogonal to a component's
   * `variant`**: it recolours the accent the surface draws from (focus ring,
   * tinted fill, selection) without changing its variant. Resolved via
   * `data-tint` attribute selectors in CSS (tokens-only, ADR-0003).
   */
  readonly tint?: LiquidColor
}

/**
 * The base for an interactive control that additionally exposes a **size axis**
 * (Button, Segmented).
 *
 * Identical to {@link ControlProps} but adds the canonical {@link Size} scale.
 * Like every control it still may NOT set `material` / `perf` — sizing is a
 * geometry axis, not a glass-material knob.
 */
export interface SizedControlProps extends ControlProps {
  /**
   * Size of the control, drawn from the canonical {@link Size} scale
   * (`mini · small · regular · large · xlarge`, ADR-0018). Resolved to geometry
   * via `data-size` attribute selectors in CSS. A component narrows this to the
   * subset it implements; `regular` is the default.
   */
  readonly size?: Size
}

/**
 * The base for a **presentational surface** (a card / panel / container whose
 * job is to *be* glass, not to be interacted with).
 *
 * This is the ONLY base permitted to set the glass `material` / `perf`: a
 * presentational surface is the thing whose material a consumer legitimately
 * chooses (`frosted · regular · clear`), whereas a control's material is fixed
 * by the component. The engine resolves the chain
 * `prop ?? <Material default> ?? "regular"`, so a bare surface inherits the
 * enclosing provider default.
 *
 * @see {@link ControlProps} — interactive controls never expose `material`
 */
export interface PresentationalProps extends LiquidBaseProps {
  /**
   * Material of the glass surface — `frosted · regular · clear` (§06).
   * Forwarded to the engine, which resolves the chain
   * `prop ?? <Material default> ?? "regular"`, so a bare surface inherits the
   * enclosing provider default.
   *
   * @defaultValue enclosing `<Material default>`, else `"regular"`
   */
  readonly material?: GlassMaterial

  /**
   * Perf budget of the glass surface (ADR-0006/0007). Forwarded to the engine
   * as `data-glass-perf`; `"high"` opts this surface into the edge-lensing
   * filter. When omitted, derives from the enclosing `<Backdrop type>` (§04).
   *
   * @defaultValue derived from `<Backdrop type>`, else `"low"`
   */
  readonly perf?: GlassPerf

  /**
   * Optional system-accent of the surface — the RESTRICTED {@link LIQUID_COLORS}
   * palette. Unlike a control, a presentational surface (e.g. `<Icon>`) may be
   * tinted directly; `tint` rides here, not on {@link LiquidBaseProps}, so the
   * axis stays opt-in. Resolved via `data-tint` selectors in CSS (ADR-0003).
   */
  readonly tint?: LiquidColor
}

/**
 * The shared prop base for every glass control in `@liquidify/react`.
 *
 * A component's `<Name>Props` `extends` this and adds its own behavioural props
 * (`onClick`, `loading`, `value`, …) plus its `children` shape. Every axis here
 * is optional: a bare control renders with library defaults and inherits the
 * enclosing `<Material>` / `<Backdrop>` / `<Theme>` provider scopes.
 */
export interface LiquidComponentProps {
  /**
   * Optional additional CSS class merged into the glass surface class. The
   * supported per-instance customisation seam: override any `--lq-*` custom
   * property from this class's CSS — the token cascade the engine reads
   * (ADR-0004). No raw inline style is involved, so this stays ADR-0003 clean.
   */
  readonly className?: string

  /**
   * Forwarded ref to the rendered element — the component's native root, or the
   * merged child element when {@link LiquidComponentProps.asChild} is set.
   */
  readonly ref?: Ref<HTMLElement>

  /**
   * Radix-style Slot composition (D4, §06). When `true`, the component merges
   * its glass surface (class, `data-*`, handlers, ref) onto its single element
   * child instead of rendering its own root, so a control can become a link or
   * wrap another library's element while keeping the glass look. The consumer
   * owns the merged element's semantics in this mode.
   *
   * @defaultValue `false`
   */
  readonly asChild?: boolean

  /**
   * Size of the control, drawn from the canonical {@link Size} scale
   * (`mini · small · regular · large · xlarge`, ADR-0018). Resolved to geometry
   * via `data-size` attribute selectors in CSS. A component narrows this to the
   * subset it implements; `regular` is the default.
   */
  readonly size?: Size

  /**
   * System-accent of the control — the web analogue of SwiftUI's `.tint(_:)`,
   * drawn from {@link LIQUID_TINTS}. **Orthogonal to a component's `variant`**:
   * it recolours the accent the control draws from (focus ring, tinted fill,
   * selection) without changing its variant. Resolved via `data-tint` attribute
   * selectors in CSS (tokens-only, ADR-0003).
   *
   * @defaultValue `"accent"` — the platform system accent (`--lq-color-accent`)
   */
  readonly tint?: LiquidTint

  /**
   * Material of the glass surface — `frosted · regular · clear` (§06).
   * Forwarded to the engine, which resolves the chain
   * `prop ?? <Material default> ?? "regular"`, so a bare control inherits the
   * enclosing provider default.
   *
   * @defaultValue enclosing `<Material default>`, else `"regular"`
   */
  readonly material?: GlassMaterial

  /**
   * Perf budget of the glass surface (ADR-0006/0007). Forwarded to the engine
   * as `data-glass-perf`; `"high"` opts this surface into the edge-lensing
   * filter. When omitted, derives from the enclosing `<Backdrop type>` (§04).
   *
   * @defaultValue derived from `<Backdrop type>`, else `"low"`
   */
  readonly perf?: GlassPerf
}
