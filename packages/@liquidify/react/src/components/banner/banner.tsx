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
 * every close path (the dismiss control, or a `closesOnClick` action).
 *
 * **A11y role by severity** (WAI-ARIA APG *Alert*): `warning` / `error` resolve
 * `role="alert"` (implicit assertive live region); `info` / `success` /
 * `neutral` resolve `role="status"` (polite); a static banner (`live={false}`)
 * is a labelled `role="region"`, not a live region. The bar container is never
 * focusable and sets no `tabIndex` (an alert must not trap focus). The `title`
 * is the accessible name (`aria-labelledby`); the `message` is associated via
 * `aria-describedby`. The status glyph is decorative (`aria-hidden`) — severity
 * is carried by glyph shape + title text, never colour alone (ADR-0019). The
 * severity accent additionally tints the SURFACE (a translucent wash over the
 * glass fill), the perimeter ring, the leading rail, and the action pills — a
 * deliberate, design-driven departure from ADR-0019's "glyph/edge only" default
 * (the reference notification-card treatment).
 *
 * **Actions are a collection** (charter §8, §16.6): every {@link BannerAction}
 * carries a stable, consumer-supplied `id`. Rows key by `id` — never
 * `role+label` — so two actions may share a visible `label`; a duplicate `id`
 * is a dev-time error (first occurrence wins) via the shared
 * {@link resolveCollection} contract. Unlike Alert, a banner action does **not**
 * auto-close: a plain press runs `onClick` only; a per-action
 * `closesOnClick: true` opts into undo-style close (`onClick` then
 * `onOpenChange(false)`, in that order). A `disabled` action is Shape N — a
 * native `disabled` `<Button>` with no `aria-disabled`, hard-suppressed.
 *
 * Title and message route through the shared {@link TextLabel} guard (ADR-0028):
 * the component supplies the HIG default first and spreads a consumer
 * `labelProps` / `messageProps` **last**, so an explicit override wins. Geometry
 * and colour resolve through `var(--lq-*)` tokens via `data-*` selectors; no raw
 * units live in source (ADR-0003). Glass lives on the **card only** — the action
 * and dismiss buttons are flat pills (`<Button variant="plain">`), mirroring
 * Alert's "glass on the card only" rule; the action pill is accent-tinted
 * (translucent accent fill + accent label) rather than tonal grey.
 *
 * @example
 * ```tsx
 * <Banner
 *   title="Upload failed"
 *   message="Check your connection and try again."
 *   status="error"
 *   actions={[{ id: "retry", label: "Retry", onClick: retry }]}
 *   onOpenChange={setOpen}
 * />
 * ```
 */
import { useGlass } from "@liquidify/glass"
import { Children, type MouseEvent, type ReactElement, type ReactNode, type Ref, useId } from "react"
import { Icon } from "../../icon"
import type { PresentationalProps } from "../../liquid-component-props"
import { resolveCollection } from "../../shared/collection/collection"
import { requireText } from "../../shared/consumer-text"
import { type LabelProps, TextLabel } from "../../shared/text-label"
import { useControllableState } from "../../shared/use-controllable-state"
import { Button } from "../button/button"

export type { PresentationalProps } from "../../liquid-component-props"

/** Severity axis — selects the status glyph and accent across the surface wash, ring, rail, and action pills. */
export type BannerStatus = "info" | "success" | "warning" | "error" | "neutral"

/** The role of a {@link BannerAction} — mirrors Alert's role palette. */
export type BannerActionRole = "default" | "cancel" | "destructive"

/**
 * The leading status glyphs, one per {@link BannerStatus}. Self-drawn from
 * basic shapes on the shared `0 0 24 24` viewBox (no Apple SF Symbol paths;
 * see the Icon registry note) and rendered through the {@link Icon} custom-glyph
 * path — the design-driven placeholder set the spec's "Out of scope" defers a
 * full glyph library to. Each is the FILLED variant (the `*.fill` SF-Symbol
 * analogue): a solid accent-coloured container (`lq-icon-glyph`, fill:
 * currentColor) with the inner mark knocked out in on-accent ink via the
 * `lq-banner-glyph-mark` / `lq-banner-glyph-mark-dot` classes. Declared at
 * module scope so every glyph is constructed once at import, independent of
 * which severity a given banner renders.
 */
const STATUS_GLYPH: Record<BannerStatus, ReactNode> = {
  // info.circle.fill analogue — a solid disc with a knocked-out lowercase "i".
  info: (
    <>
      <circle className="lq-icon-glyph" cx="12" cy="12" r="9" />
      <circle className="lq-banner-glyph-mark-dot" cx="12" cy="8" r="1.2" />
      <path className="lq-banner-glyph-mark" strokeWidth="2" strokeLinecap="round" d="M12 11.5v5" />
    </>
  ),
  // checkmark.circle.fill analogue — a solid disc with a knocked-out tick.
  success: (
    <>
      <circle className="lq-icon-glyph" cx="12" cy="12" r="9" />
      <path
        className="lq-banner-glyph-mark"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8 12.5 11 15.5 16 9"
      />
    </>
  ),
  // exclamationmark.triangle.fill analogue — a solid rounded triangle with a knocked-out bang.
  warning: (
    <>
      <path className="lq-icon-glyph" strokeLinejoin="round" d="M12 3.5 21 19a1 1 0 0 1-.87 1.5H3.87A1 1 0 0 1 3 19z" />
      <path className="lq-banner-glyph-mark" strokeWidth="2" strokeLinecap="round" d="M12 9.5v4" />
      <circle className="lq-banner-glyph-mark-dot" cx="12" cy="17" r="1.2" />
    </>
  ),
  // xmark.octagon.fill analogue — a solid octagon with a knocked-out cross.
  error: (
    <>
      <path className="lq-icon-glyph" strokeLinejoin="round" d="M8.5 3.5h7L20.5 8.5v7L15.5 20.5h-7L3.5 15.5v-7z" />
      <path
        className="lq-banner-glyph-mark"
        strokeWidth="2"
        strokeLinecap="round"
        d="M9.5 9.5 14.5 14.5M14.5 9.5 9.5 14.5"
      />
    </>
  ),
  // neutral — a solid disc with a knocked-out dot (an unstyled "notice" marker).
  neutral: (
    <>
      <circle className="lq-icon-glyph" cx="12" cy="12" r="9" />
      <circle className="lq-banner-glyph-mark-dot" cx="12" cy="12" r="2.2" />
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
  /** Semantic role: `default` (plain), `cancel` (dismiss), `destructive` (red). */
  readonly role?: BannerActionRole
  /** Runs once with the native click event. preventDefault() cancels optional dismissal. */
  readonly onClick?: (event: MouseEvent<HTMLButtonElement>) => void
  /** Disable the action — dimmed, not focusable, not activatable (Shape N). */
  readonly disabled?: boolean
  /**
   * Opt-in per-action close: when `true`, `onClick` runs then `onOpenChange(false)`
   * fires once unless the event is cancelled. Default `false` — banner actions do not
   * auto-close (unlike Alert).
   */
  readonly closesOnClick?: boolean
}

/** Props for {@link Banner}. */
interface BannerBaseProps extends PresentationalProps<HTMLDivElement> {
  /** The bar's primary content — required, the `aria-labelledby` target. */
  readonly title: ReactNode

  /** Optional secondary copy; the `aria-describedby` target. */
  readonly message?: string | ReactNode

  /**
   * Optional bulleted supporting points. Each item receives the same native
   * Banner message typography configured through `messageProps`.
   */
  readonly items?: readonly ReactNode[]

  /**
   * Leading decorative content, rendered as supplied. Strings are literal text,
   * not icon registry names; use `<Icon name="info.circle" />` for a named glyph.
   * When omitted a status-default glyph is derived from {@link BannerProps.status}.
   */
  readonly icon?: string | ReactNode

  /**
   * Severity axis — selects the default glyph, the accent applied to the
   * translucent surface wash, perimeter ring, rail, and action pills, and the
   * derived a11y `role`. Glyph shape and text also communicate severity.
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

  /** Fires with the next boolean on every close path (dismiss, or `closesOnClick` action). */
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
   * Custom dismiss content, rendered as supplied. Strings are literal text;
   * use `<Icon name="xmark" />` for a named glyph. When omitted the default
   * self-drawn cross renders. Purely visual: the
   * control keeps its `aria-label` ({@link BannerProps.dismissLabel}) either way.
   */
  readonly dismissIcon?: string | ReactNode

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

interface BannerPersistentProps extends BannerBaseProps {
  readonly dismissible: false
}
interface BannerDismissibleProps extends BannerBaseProps {
  readonly dismissible?: boolean
  readonly dismissLabel: string
}
export type BannerProps = BannerPersistentProps | BannerDismissibleProps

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
  items,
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
  dismissLabel,
  dismissIcon,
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
  if (dismissible) requireText(dismissLabel, "Banner.dismissLabel")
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

  const hasMessage = message != null || (items?.length ?? 0) > 0
  // Severity → live-region role (WAI-ARIA APG Alert): a static banner opts out
  // of the live region entirely; warning/error announce assertively; the polite
  // severities announce without interrupting.
  const role = !live ? "region" : status === "warning" || status === "error" ? "alert" : "status"
  // The leading glyph: a consumer `icon` wins; otherwise the status default.
  const glyph = icon != null ? icon : <Icon glyph={STATUS_GLYPH[status]} name={`banner-${status}`} />
  // The dismiss glyph: a consumer `dismissIcon` wins; otherwise the `xmark`.
  const dismissGlyph = dismissIcon != null ? dismissIcon : <Icon glyph={DISMISS_GLYPH} name="banner-dismiss" />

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
      {/* Decorative severity rail — accent cap segment, the filled status
          glyph, then a thin accent line stretching to the card's bottom (the
          rail always renders in full, whatever the content height). Entirely
          presentational: severity semantics live in the derived `role` +
          title text, so the whole column is aria-hidden. */}
      <span className="lq-banner-rail" aria-hidden="true">
        <span className="lq-banner-rail-cap" />
        <span className="lq-banner-glyph" data-status={status}>
          {glyph}
        </span>
        <span className="lq-banner-rail-line" />
      </span>

      {/* Content column — title over optional message, action row at the
          bottom-left (under the text, not trailing it). */}
      <div className="lq-banner-body">
        <div className="lq-banner-text">
          <span id={titleId} className="lq-banner-title">
            <TextLabel variant="body" weight={hasMessage ? "semibold" : undefined} color="primary" {...labelProps}>
              {title}
            </TextLabel>
          </span>
          {message != null ? (
            <span id={messageId} className="lq-banner-message">
              <TextLabel variant="footnote" color="secondary" {...messageProps}>
                {message}
              </TextLabel>
            </span>
          ) : null}
          {(items?.length ?? 0) > 0 ? (
            <ul id={message == null ? messageId : undefined} className="lq-banner-items">
              {Children.map(items, (item) => (
                <li>
                  <TextLabel variant="footnote" color="secondary" {...messageProps}>
                    {item}
                  </TextLabel>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        {resolvedActions.length > 0 ? (
          <div className="lq-banner-actions">
            {resolvedActions.map((action) => {
              const actionRole = action.role ?? "default"
              return (
                <Button
                  aria-label={action.label}
                  key={action.id}
                  variant="plain"
                  role={actionRole === "default" ? undefined : actionRole}
                  className="lq-banner-action"
                  disabled={action.disabled}
                  onClick={(event) => {
                    action.onClick?.(event)
                    if (!event.defaultPrevented && action.closesOnClick) setOpen(false)
                  }}
                >
                  {action.label}
                </Button>
              )
            })}
          </div>
        ) : null}
      </div>

      {dismissible ? (
        <Button
          variant="plain"
          className="lq-banner-dismiss"
          aria-label={requireText(dismissLabel, "Banner.dismissLabel")}
          onClick={() => setOpen(false)}
        >
          {dismissGlyph}
        </Button>
      ) : null}
    </div>
  )
}
