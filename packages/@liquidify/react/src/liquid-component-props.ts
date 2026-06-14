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
