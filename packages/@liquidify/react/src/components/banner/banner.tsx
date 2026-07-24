"use client"

/**
 * Banner — the inline, non-modal status / notification bar of the
 * `\@liquidify/react` package (LQ-751).
 *
 * A persistent, in-flow glass bar that surfaces a short status or notification
 * without blocking the page: a leading **status glyph**, a **title**, an
 * optional secondary **message**, an optional trailing row of **actions**, and
 * an optional **dismiss** control. Unlike {@link Alert}, Banner is
 * **non-modal** — no scrim, no focus trap, no centering, no `Overlay`
 * composition; it lives in normal document flow and owns its own semantic root
 * directly. It is the design-driven analogue of a SwiftUI `Label` + system
 * status `Image(systemName:)` presented as a notification bar (there is no
 * one-to-one SwiftUI `Banner` initialiser — see the spec's SwiftUI → React
 * prop map).
 *
 * @remarks
 * Spec: LQ-751 (design-driven). `BannerProps extends PresentationalProps`
 * (ADR-0023): Banner is a presentational surface, so a consumer may choose the
 * bar's glass `material` — it is not a value-bearing control (no `size`, no
 * `tint`, no `value`). It exposes the presentation (open) triad only (ADR-0015),
 * run through the shared {@link useControllableState} machine: `open`
 * (controlled), `defaultOpen` (uncontrolled seed, default `true` — a banner
 * passed no `open` renders visible), and `onOpenChange`, which fires once on
 * every close path (the dismiss control, or a `closesOnPress` action).
 *
 * **A11y role by severity** (WAI-ARIA APG *Alert*): `warning` / `error` resolve
 * `role="alert"` (implicit assertive live region); `info` / `success` /
 * `neutral` resolve `role="status"` (polite); a static banner (`live={false}`)
 * is a labelled `role="region"`, not a live region. The bar container is never
 * focusable and sets no `tabIndex` (an alert must not trap focus). The `title`
 * is the accessible name (`aria-labelledby`); the `message` is associated via
 * `aria-describedby`. The status glyph is decorative (`aria-hidden`) — severity
 * is carried by glyph shape + title text, never colour alone (ADR-0019).
 *
 * **Actions are a collection** (charter §8, §16.6): every {@link BannerAction}
 * carries a stable, consumer-supplied `id`. Rows key by `id` — never
 * `role+label` — so two actions may share a visible `label`; a duplicate `id`
 * is a dev-time error (first occurrence wins) via the shared
 * {@link resolveCollection} contract. Unlike Alert, a banner action does **not**
 * auto-close: a plain press runs `onPress` only; a per-action
 * `closesOnPress: true` opts into undo-style close (`onPress` then
 * `onOpenChange(false)`, in that order). A `disabled` action is Shape N — a
 * native `disabled` `<Button>` with no `aria-disabled`, hard-suppressed.
 *
 * Title and message route through the shared {@link TextLabel} guard (ADR-0028):
 * the component supplies the HIG default first and spreads a consumer
 * `labelProps` / `messageProps` **last**, so an explicit override wins. Geometry
 * and colour resolve through `var(--lq-*)` tokens via `data-*` selectors; no raw
 * units live in source (ADR-0003). Glass lives on the **bar only** — the action
 * and dismiss buttons are flat tonal pills (`<Button variant="plain">`),
 * mirroring Alert's "glass on the card only" rule.
 *
 * @example
 * ```tsx
 * <Banner
 *   title="Upload failed"
 *   message="Check your connection and try again."
 *   status="error"
 *   actions={[{ id: "retry", label: "Retry", onPress: retry }]}
 *   onOpenChange={setOpen}
 * />
 * ```
 */
import { useGlass } from "@liquidify/glass"
import { type ReactElement, type ReactNode, type Ref, useId } from "react"
import { Icon } from "../../icon"
import type { PresentationalProps } from "../../liquid-component-props"
import { resolveCollection } from "../../shared/collection/collection"
import { type LabelProps, TextLabel } from "../../shared/text-label"
import { useControllableState } from "../../shared/use-controllable-state"
import { Button } from "../button/button"

export type { PresentationalProps } from "../../liquid-component-props"

/** Severity axis — selects the default status glyph + accent colour (glyph/edge only). */
export type BannerStatus = "info" | "success" | "warning" | "error" | "neutral"

/** The role of a {@link BannerAction} — mirrors Alert's role palette. */
export type BannerActionRole = "default" | "cancel" | "destructive"

/**
 * The leading status glyphs, one per {@link BannerStatus}. Self-drawn from
 * basic shapes on the shared `0 0 24 24` viewBox (no Apple SF Symbol paths;
 * see the Icon registry note) and rendered through the {@link Icon} custom-glyph
 * path — the design-driven placeholder set the spec's "Out of scope" defers a
 * full glyph library to. Declared at module scope so every glyph is constructed
 * once at import, independent of which severity a given banner renders.
 */
const STATUS_GLYPH: Record<BannerStatus, ReactNode> = {
  // info.circle analogue — a ringed lowercase "i".
  info: (
    <>
      <circle className="lq-icon-wave" cx="12" cy="12" r="9" strokeWidth="1.5" />
      <circle className="lq-icon-glyph" cx="12" cy="8" r="1.1" />
      <path className="lq-icon-wave" strokeWidth="2" strokeLinecap="round" d="M12 11.5v5" />
    </>
  ),
  // checkmark.circle analogue — a tick inside a ring.
  success: (
    <>
      <circle className="lq-icon-wave" cx="12" cy="12" r="9" strokeWidth="1.5" />
      <path
        className="lq-icon-wave"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8 12.5 11 15.5 16 9"
      />
    </>
  ),
  // exclamationmark.triangle analogue — a bang inside a rounded triangle.
  warning: (
    <>
      <path
        className="lq-icon-wave"
        strokeWidth="1.5"
        strokeLinejoin="round"
        d="M12 3.5 21 19a1 1 0 0 1-.87 1.5H3.87A1 1 0 0 1 3 19z"
      />
      <path className="lq-icon-wave" strokeWidth="2" strokeLinecap="round" d="M12 9v4.5" />
      <circle className="lq-icon-glyph" cx="12" cy="17" r="1.1" />
    </>
  ),
  // xmark.octagon analogue — a cross inside an octagon.
  error: (
    <>
      <path
        className="lq-icon-wave"
        strokeWidth="1.5"
        strokeLinejoin="round"
        d="M8.5 3.5h7L20.5 8.5v7L15.5 20.5h-7L3.5 15.5v-7z"
      />
      <path className="lq-icon-wave" strokeWidth="2" strokeLinecap="round" d="M9.5 9.5 14.5 14.5M14.5 9.5 9.5 14.5" />
    </>
  ),
  // neutral — a ringed dot (an unstyled "notice" marker).
  neutral: (
    <>
      <circle className="lq-icon-wave" cx="12" cy="12" r="9" strokeWidth="1.5" />
      <circle className="lq-icon-glyph" cx="12" cy="12" r="2.2" />
    </>
  ),
}

/** The trailing dismiss glyph — a self-drawn `xmark` cross. */
const DISMISS_GLYPH: ReactNode = (
  <path className="lq-icon-wave" strokeWidth="2" strokeLinecap="round" d="M6 6 18 18M18 6 6 18" />
)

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
 * Renders a single `className="lq-banner"` glass `<div>` root (its class begins
 * with `lq-banner` so the surface is targetable and truthfully SSR-marked)
 * carrying the severity-derived a11y `role`, `aria-labelledby` → title, and
 * `aria-describedby` → message. Returns `null` while dismissed, so a consumer's
 * `ref` is `null` exactly when the bar is not in the DOM.
 */
export const Banner = ({
  title,
  message,
  icon,
  status = "info",
  actions,
  dismissible = true,
  live = true,
  open,
  defaultOpen = true,
  onOpenChange,
  labelProps,
  messageProps,
  dismissLabel = "Dismiss",
  id,
  className,
  material,
  perf,
  ref,
}: BannerProps): ReactElement | null => {
  const [resolvedOpen, setOpen] = useControllableState<boolean>({
    value: open,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
    componentName: "Banner",
    propName: "open",
  })
  const titleId = useId()
  const messageId = useId()

  // Glass surface via `useGlass` directly (not `GlassPrimitive`) so the root's
  // own `lq-banner` class leads the class list — Button's idiom — keeping the
  // surface targetable and the SSR marker (`class="lq-banner…`) truthful.
  const {
    props: { className: glassClassName, ...glassAttrs },
  } = useGlass({ material, perf })

  // Collection identity (§16.6): key rows by the consumer-supplied `id`, and
  // dev-validate id uniqueness (first occurrence wins in every environment).
  const resolvedActions = resolveCollection(actions ?? [], "Banner")

  const hasMessage = message != null
  // Severity → live-region role (WAI-ARIA APG Alert): a static banner opts out
  // of the live region entirely; warning/error announce assertively; the polite
  // severities announce without interrupting.
  const role = !live ? "region" : status === "warning" || status === "error" ? "alert" : "status"
  // The leading glyph: a consumer `icon` wins; otherwise the status default.
  const glyph = icon != null ? icon : <Icon glyph={STATUS_GLYPH[status]} name={`banner-${status}`} />

  // Dismissed → nothing renders (the ref is therefore `null` while closed). The
  // hooks above always run first, so this early return never reorders them.
  if (!resolvedOpen) return null

  return (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: `role` is always a severity-derived live-region role ("alert" | "status" | "region"), each of which supports aria-labelledby / aria-describedby (spec ## Accessibility); Biome cannot resolve the dynamic value so it falls back to the generic <div> role.
    <div
      ref={ref}
      {...glassAttrs}
      id={id}
      role={role}
      aria-labelledby={titleId}
      aria-describedby={hasMessage ? messageId : undefined}
      data-status={status}
      className={["lq-banner", glassClassName, className].filter(Boolean).join(" ")}
    >
      <span className="lq-banner-glyph" data-status={status} aria-hidden="true">
        {glyph}
      </span>

      <div className="lq-banner-text">
        <span id={titleId} className="lq-banner-title">
          <TextLabel variant="body" weight={hasMessage ? "semibold" : undefined} color="primary" {...labelProps}>
            {title}
          </TextLabel>
        </span>
        {hasMessage ? (
          <span id={messageId} className="lq-banner-message">
            <TextLabel variant="footnote" color="secondary" {...messageProps}>
              {message}
            </TextLabel>
          </span>
        ) : null}
      </div>

      {resolvedActions.length > 0 ? (
        <div className="lq-banner-actions">
          {resolvedActions.map((action) => {
            const actionRole = action.role ?? "default"
            return (
              <Button
                key={action.id}
                variant="plain"
                role={actionRole === "default" ? undefined : actionRole}
                className="lq-banner-action"
                disabled={action.disabled}
                onClick={() => {
                  action.onPress?.()
                  if (action.closesOnPress) setOpen(false)
                }}
              >
                {action.label}
              </Button>
            )
          })}
        </div>
      ) : null}

      {dismissible ? (
        <Button variant="plain" className="lq-banner-dismiss" aria-label={dismissLabel} onClick={() => setOpen(false)}>
          <Icon glyph={DISMISS_GLYPH} name="banner-dismiss" />
        </Button>
      ) : null}
    </div>
  )
}
