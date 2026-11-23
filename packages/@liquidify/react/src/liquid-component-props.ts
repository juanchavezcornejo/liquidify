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
 * The system-accent palette a control can adopt via its {@link TintableControlProps.tint}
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

/** The sentinel selecting the app-configurable system accent (not a fixed hue). */
export const LIQUID_ACCENT = "accent" as const

/**
 * A control's `tint`: one of the thirteen fixed {@link LIQUID_COLORS} system
 * hues, **or** `"accent"` — the app-configurable *system accent*.
 *
 * `"accent"` is deliberately not a colour: it resolves to the `--lq-color-accent`
 * token, which an app can override (e.g. via `LiquidTokenProvider`, or any
 * cascade-scoped `--lq-color-accent`) to rebrand every accent-tinted control at
 * once — the web analogue of SwiftUI's `.accentColor` / `.tint(.accentColor)`.
 * The fixed hues stay constant; only `"accent"` follows the app's brand colour.
 * Resolves via `data-tint` selectors in CSS (ADR-0003 — no raw colour in source).
 */
export type LiquidTintValue = LiquidColor | typeof LIQUID_ACCENT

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
 * @see {@link PresentationalProps} — surfaces that set material (tint-free)
 */
export interface LiquidBaseProps<E extends HTMLElement = HTMLElement> {
  /**
   * Optional additional CSS class merged into the glass surface class. The
   * supported per-instance customisation seam: override any `--lq-*` custom
   * property from this class's CSS — the token cascade the engine reads
   * (ADR-0004). No raw inline style is involved, so this stays ADR-0003 clean.
   */
  readonly className?: string

  /**
   * Forwarded ref to the rendered element — the component's native root (or the
   * merged child element on a component that opts into {@link SlottableProps}).
   *
   * Generic over `E` (charter `docs/api-conventions.md` §4 rule 1, default
   * `HTMLElement`) so a component with a polymorphic root (Link's navigation /
   * action mode union, Text's `as`) can instantiate the concrete element per
   * variant instead of leaving every consumer with a widened `Ref<HTMLElement>`.
   * A component that does not narrow simply inherits the `HTMLElement` default —
   * source-compatible with every pre-existing non-generic `extends ControlProps`.
   */
  readonly ref?: Ref<E>
}

/**
 * Opt-in Slot-composition seam (D4, §06). Mixed in ONLY by components that
 * actually wire Radix-style Slot (Button). It is deliberately NOT on
 * {@link LiquidBaseProps}, so a component that does not wire Slot type-REJECTS
 * `asChild` rather than silently ignoring it (A15).
 */
export interface SlottableProps {
  /**
   * Radix-style Slot composition. When `true`, the component merges its glass
   * surface (class, `data-*`, handlers, ref) onto its single element child
   * instead of rendering its own root, so a control can become a link or wrap
   * another library's element while keeping the glass look. The consumer owns
   * the merged element's semantics in this mode.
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
export interface ControlProps<E extends HTMLElement = HTMLElement> extends LiquidBaseProps<E> {}

/**
 * Common contract for semantic compositions of existing library primitives.
 * Compositions retain native attributes and refs without owning a control size,
 * glass material or performance axis. See ADR-0030.
 */
export interface ComposedProps<E extends HTMLElement = HTMLElement> extends LiquidBaseProps<E> {}

/**
 * The base for an interactive control that **adopts the system accent** via
 * `tint` (Toggle, Slider, Button) — the web analogue of SwiftUI's `.tint(_:)`.
 *
 * `tint` lives here, NOT on {@link LiquidBaseProps}, so it is opt-in: a control
 * that is never tinted extends {@link ControlProps} / {@link SizedControlProps}
 * and simply does not carry the axis (no `Omit` needed). A tintable+sized
 * control (Button) extends both `SizedControlProps` and this.
 */
export interface TintableControlProps<E extends HTMLElement = HTMLElement> extends ControlProps<E> {
  /**
   * System-accent of the control — drawn from the RESTRICTED {@link LIQUID_COLORS}
   * palette (the thirteen Apple system colours). **Orthogonal to a component's
   * `variant`**: it recolours the accent the surface draws from (focus ring,
   * tinted fill, selection) without changing its variant. Resolved via
   * `data-tint` attribute selectors in CSS (tokens-only, ADR-0003).
   */
  readonly tint?: LiquidTintValue
}

/**
 * The base for an interactive control that additionally exposes a **size axis**
 * (Button, Segmented).
 *
 * Identical to {@link ControlProps} but adds the canonical {@link Size} scale.
 * Like every control it still may NOT set `material` / `perf` — sizing is a
 * geometry axis, not a glass-material knob.
 */
export interface SizedControlProps<E extends HTMLElement = HTMLElement> extends ControlProps<E> {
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
 * This base is **tint-free** (P0.B6, audit 2026-07): no presentational surface
 * on the hierarchy today recolours itself from the system-accent palette, so
 * the axis would be accepted-and-ignored. A surface that genuinely adopts an
 * accent declares its own `tint?: LiquidTintValue` (Icon does exactly this)
 * rather than inheriting a dead knob from the base.
 *
 * @see {@link ControlProps} — interactive controls never expose `material`
 */
export interface PresentationalProps<E extends HTMLElement = HTMLElement> extends LiquidBaseProps<E> {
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
}

/**
 * The base for a presentational surface that additionally exposes a **size
 * axis** (Dialog, LQ-748).
 *
 * Identical to {@link PresentationalProps} but adds the canonical {@link Size}
 * scale — the presentational twin of {@link SizedControlProps}. A
 * presentational surface with fixed geometry (Alert, which pins its card to a
 * single width) extends {@link PresentationalProps} directly and carries no
 * `size`; one that lets the consumer choose a card width (Dialog) extends
 * this base instead.
 *
 * @remarks Added alongside `size_sized_controls_only` (ADR-0023 amendment,
 * LQ-748): that checker permits a `size` prop when the component's
 * `<Name>Props` reaches either this base or `SizedControlProps`.
 */
export interface SizedPresentationalProps<E extends HTMLElement = HTMLElement> extends PresentationalProps<E> {
  /**
   * Size of the surface, drawn from the canonical {@link Size} scale
   * (`mini · small · regular · large · xlarge`, ADR-0018). Resolved to
   * geometry via `data-size` attribute selectors in CSS. A component narrows
   * this to the subset it implements; `regular` is the default.
   */
  readonly size?: Size
}
