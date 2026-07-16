"use client"

/**
 * Banner — the inline, non-modal status / notification bar of the
 * `\@liquidify/react` package (LQ-751).
 *
 * **Pre-implementation skeleton** (TDD red, component-agent-preamble §5): this
 * file declares Banner's full public API per `spec.md`, but does not yet wire
 * the glass surface, status glyph, ARIA role derivation, the actions row, the
 * dismiss control, or the enter/exit motion. Every assertion in
 * `banner.test.tsx` / `banner.e2e.spec.ts` that exercises those behaviours is
 * expected to fail (red) against this stub — the failing suite lands first
 * (this commit); `/implement` makes it green next (`tdd_ordering`).
 *
 * @remarks
 * Spec: LQ-751 (design-driven — no SwiftUI `Banner` type; see spec.md's
 * SwiftUI → React prop map). `BannerProps extends PresentationalProps`
 * (ADR-0023): Banner is a presentational surface, not a value-bearing
 * control — no `size`, no `tint`, no `value`. It exposes the presentation
 * (open) triad only (ADR-0015).
 */
import type { ReactElement, ReactNode, Ref } from "react"
import type { PresentationalProps } from "../../liquid-component-props"
import type { LabelProps } from "../../shared/text-label"

export type { PresentationalProps } from "../../liquid-component-props"

/** Severity axis — selects the default status glyph + accent colour (glyph/edge only). */
export type BannerStatus = "info" | "success" | "warning" | "error" | "neutral"

/** The role of a {@link BannerAction} — mirrors Alert's role palette. */
export type BannerActionRole = "default" | "cancel" | "destructive"

/** One button in a {@link Banner}'s trailing action row. */
export interface BannerAction {
  /**
   * Stable, consumer-supplied identity (charter §8, §16.6) — the React key and
   * collection identity, never derived from `role`/`label`. A duplicate `id` is
   * a dev-time error; two actions may share a visible `label`.
   */
  readonly id: string
  /** The visible button label (also its accessible name). */
  readonly label: string
  /** Semantic role: `default` (plain), `cancel` (bold), `destructive` (red). */
  readonly role?: BannerActionRole
  /** Run when the action is activated. Fires at most once per press. */
  readonly onPress?: () => void
  /** Disable the action — dimmed, not focusable, not activatable (Shape N). */
  readonly disabled?: boolean
  /**
   * Opt-in per-action close: when `true`, `onPress` runs then `onOpenChange(false)`
   * fires once, in that order. Default `false` — banner actions do not
   * auto-close (unlike Alert).
   */
  readonly closesOnPress?: boolean
}

/** Props for {@link Banner}. */
export interface BannerProps extends PresentationalProps<HTMLDivElement> {
  /** The bar's primary text — required, the `aria-labelledby` target. */
  readonly title: string

  /** Optional secondary copy; the `aria-describedby` target. */
  readonly message?: string | ReactNode

  /**
   * Leading status glyph. An SF-Symbol-style name string or a node; when
   * omitted a status-default glyph is derived from {@link BannerProps.status}.
   */
  readonly icon?: string | ReactNode

  /**
   * Severity axis — selects the default glyph + accent colour (glyph/edge
   * only, never a full-surface wash, ADR-0019) and the derived a11y `role`.
   *
   * @defaultValue `"info"`
   */
  readonly status?: BannerStatus

  /** Trailing action row, keyed by each action's stable `id`. */
  readonly actions?: readonly BannerAction[]

  /**
   * Renders the trailing `xmark` dismiss control when `true`.
   *
   * @defaultValue `true`
   */
  readonly dismissible?: boolean

  /**
   * When `false`, the banner is a static, labelled `role="region"` (not a live
   * region) — for banners present at page load rather than dynamically raised.
   *
   * @defaultValue `true`
   */
  readonly live?: boolean

  /** Controlled open state. Passing it switches Banner to controlled mode. */
  readonly open?: boolean

  /**
   * Uncontrolled seed for the open state — a banner passed no `open` renders
   * visible.
   *
   * @defaultValue `true`
   */
  readonly defaultOpen?: boolean

  /** Fires with the next boolean on every close path (dismiss, or `closesOnPress` action). */
  readonly onOpenChange?: (open: boolean) => void

  /**
   * Per-instance typography override for the title, forwarded to the internal
   * `Text` (ADR-0028). Spread last over the computed default.
   */
  readonly labelProps?: LabelProps

  /**
   * Per-instance typography override for the message, forwarded to the
   * internal `Text` (ADR-0028). Spread last over the `footnote`/`secondary`
   * default.
   */
  readonly messageProps?: LabelProps

  /** Accessible name override for the dismiss control. @defaultValue `"Dismiss"` */
  readonly dismissLabel?: string

  /**
   * Native `id` forwarded to the bar root (charter §8: no silently-discarded
   * inherited props).
   */
  readonly id?: string

  /**
   * Forwarded ref to the rendered element — the bar `<div>` carrying the a11y
   * role; attached while `open` and `null` while dismissed.
   */
  readonly ref?: Ref<HTMLDivElement>
}

/**
 * Banner — the glass inline status bar. See {@link BannerProps}.
 *
 * @remarks
 * Skeleton stub (LQ-751 TDD red) — see the module remarks above. Renders the
 * title only, always, ignoring `status` / `message` / `icon` / `actions` /
 * `dismissible` / `open` / `ref` / `material` / `perf`; none of the a11y role
 * derivation, glass surface, or motion described in spec.md is implemented
 * yet.
 */
export const Banner = ({ title, className, material, perf, ref }: BannerProps): ReactElement => {
  // TODO(LQ-751 /implement): glass surface (GlassPrimitive/useGlass), status
  // glyph + accent, role derivation (status → alert/status/region), actions
  // row (resolveCollection), dismiss control, open/defaultOpen/onOpenChange
  // wiring, motion. `className` / `material` / `perf` / `ref` are already
  // wired onto the stub root (public_prop_consumption, P0.B6) so a consumer
  // never gets a silent no-op on those axes even before the glass surface
  // lands; every OTHER prop above this line is a deliberate no-op in this
  // stub — the failing suite exercises them.
  return (
    <div
      ref={ref}
      className={["lq-banner", className].filter(Boolean).join(" ")}
      data-material={material}
      data-perf={perf}
    >
      {title}
    </div>
  )
}
