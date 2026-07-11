"use client"

/**
 * Link — the navigation/action surface of `\@liquidify/react`, and the shared
 * base {@link ShareLink} specialises.
 *
 * Polymorphic over its root. Given an {@link LinkProps.href | href} it is the
 * web analogue of SwiftUI `Link(_:destination:)` — a native `<a href>` merged
 * with the composed {@link Button}'s Liquid Glass surface via `asChild` (D4 /
 * Slot composition), so activating it leaves the page. Given **no** href it is
 * an action trigger — a native `<button>` (the shape ShareLink composes for its
 * share action). Either way the variant taxonomy, size, tint, press motion, and
 * icon slots are Button's, reused, not re-derived.
 *
 * Glass obligation (ADR-0012 / D3): Link owns no surface of its own — the
 * obligatory Liquid Glass material is rendered by the composed {@link Button}
 * through its `useGlass()` engine; Link never calls `useGlass` directly, and
 * owns no `--lq-*` tokens of its own.
 *
 * @remarks
 * Spec: LQ-721. Link is the shared base ShareLink composes, so it carries the
 * full Button surface (all variants + the `small · regular · large` size axis),
 * superseding the earlier restricted-variant / non-sizable stance (ADR-0023,
 * amended).
 *
 * @example
 * ```tsx
 * <Link href="https://developer.apple.com">Apple Developer</Link>
 * ```
 *
 * @example
 * ```tsx
 * <Link href="https://docs.example.com" variant="bordered" leadingIcon={<Icon name="safari" />} target="_blank">
 *   Documentation
 * </Link>
 * ```
 *
 * @example
 * ```tsx
 * // Action mode — no href → a native <button>, the ShareLink composition shape.
 * <Link leadingIcon={<Icon name="share" />} aria-label="Share" onPress={share} />
 * ```
 */
import type { MouseEvent, ReactElement, ReactNode } from "react"
import type { SizedControlProps, TintableControlProps } from "../../liquid-component-props"
import { PressableContent } from "../../shared/pressable-surface"
import "../../styles.css"
import { Button, type ButtonSize, type ButtonVariant } from "../button/button"

export type { ButtonSize, ButtonVariant, LiquidColor } from "../button/button"

/**
 * The web-only anchor `target` values Link recognises. `"_blank"` is the one
 * with behavioural consequences (auto `rel`, the visually-hidden "(opens in new
 * tab)" suffix); the rest pass through to the native anchor verbatim.
 */
export type LinkTarget = "_blank" | "_self" | "_parent" | "_top"

/**
 * Props for the {@link Link} component.
 *
 * Extends {@link SizedControlProps} & {@link TintableControlProps} — Link is a
 * sized, tintable interactive control (the surface axes are the composed
 * {@link Button}'s). {@link href} is **optional**: present → navigation (an
 * `<a>`), absent → action (a `<button>`).
 */
export interface LinkProps extends SizedControlProps, TintableControlProps {
  /**
   * The destination URL — SwiftUI `Link(destination:)`. Rendered as the anchor's
   * native `href`. Omit for **action mode**, where Link renders a `<button>`
   * (e.g. the surface {@link ShareLink} composes for its share action).
   */
  readonly href?: string

  /**
   * The visible content and accessible-name source — SwiftUI
   * `Link(_ title:, destination:)` (a string title) or
   * `Link(destination:) { Label }` (an arbitrary node). An icon-only trigger
   * (no visible text, only {@link leadingIcon} / {@link trailingIcon})
   * **requires** an explicit {@link LinkProps."aria-label" | aria-label}
   * (WCAG 2.1 SC 1.1.1).
   */
  readonly children?: ReactNode

  /**
   * Visual variant — the SwiftUI `buttonStyle`, forwarded verbatim to the
   * composed {@link Button}. The full Button set is available.
   *
   * @defaultValue `"plain"`
   */
  readonly variant?: ButtonVariant

  /**
   * Control size — the `small · regular · large` subset, forwarded to
   * {@link Button}.
   *
   * @defaultValue Button's own default (`"regular"`).
   */
  readonly size?: ButtonSize

  /**
   * Disables the control. In action mode this is the native `<button>`
   * `disabled` attribute (removed from tab order, all interaction suppressed).
   * In navigation mode a native anchor has no `disabled`, so the link is marked
   * `aria-disabled` and its default navigation + handlers are prevented.
   */
  readonly disabled?: boolean

  /** Leading glyph rendered before the label (e.g. an `<Icon>`). */
  readonly leadingIcon?: ReactNode

  /** Trailing glyph rendered after the label. */
  readonly trailingIcon?: ReactNode

  /**
   * New-tab vs same-tab navigation (web-only; SwiftUI's `openURL` has no "new
   * window" concept). `"_blank"` opens a new browsing context, auto-adds
   * `rel="noopener noreferrer"` (never independently settable), and appends a
   * visually-hidden `" (opens in new tab)"` suffix to the accessible name.
   *
   * @defaultValue same-tab (no `target` attribute)
   */
  readonly target?: LinkTarget

  /**
   * Click / activation handler — surfaced for analytics/interception. In
   * navigation mode it fires alongside navigation and does **not** call
   * `preventDefault()` internally.
   */
  readonly onClick?: (event: MouseEvent<HTMLElement>) => void

  /**
   * Alternate spelling of {@link LinkProps.onClick | onClick}, matching the
   * `onPress` naming this package uses for row-level action closures. Both fire,
   * in order, when supplied.
   */
  readonly onPress?: (event: MouseEvent<HTMLElement>) => void

  /** Accessible name override — required when {@link LinkProps.children} is icon-only. */
  readonly "aria-label"?: string
}

/**
 * Link — the navigation/action surface of `\@liquidify/react`.
 *
 * @param props - See {@link LinkProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR, biome).
 * - Owns no `--lq-*` tokens; every visual value is Button's.
 * - Navigation mode merges Button's glass onto the `<a>` via `asChild`; because
 *   that Slot seam does not render Button's content row, Link assembles its own
 *   {@link PressableContent} inside the anchor to carry the icon slots + gap
 *   (the `lq-button-content` host class matches Button's content geometry).
 */
export const Link = ({
  href,
  children,
  variant = "plain",
  size,
  tint,
  disabled = false,
  leadingIcon,
  trailingIcon,
  target,
  onClick,
  onPress,
  className,
  ref: forwardedRef,
  "aria-label": ariaLabel,
}: LinkProps): ReactElement => {
  // Button's onClick is typed to <button>; the handler fires from either root,
  // so it is widened to HTMLElement here and re-narrowed at the Button seam.
  const handleClick = (event: MouseEvent<HTMLElement>): void => {
    if (disabled) {
      // Native <button disabled> never emits a click; this guards the anchor,
      // which has no native disabled — prevent navigation + suppress handlers.
      event.preventDefault()
      return
    }
    onClick?.(event)
    onPress?.(event)
  }
  const onButtonClick = handleClick as (event: MouseEvent<HTMLButtonElement>) => void

  // Action mode — no destination. A plain Button (native <button>) gives the
  // glass surface, content row, icon slots, icon-only stamping, and native
  // `disabled` for free.
  if (href === undefined) {
    return (
      <Button
        variant={variant}
        size={size}
        tint={tint}
        disabled={disabled}
        className={className}
        ref={forwardedRef}
        onClick={onButtonClick}
        leadingIcon={leadingIcon}
        trailingIcon={trailingIcon}
        aria-label={ariaLabel}
      >
        {children}
      </Button>
    )
  }

  // Navigation mode — merge Button's glass onto a native <a href>.
  const isNewTab = target === "_blank"
  // rel is never independently settable (security-critical, ADR-0017) — a pure
  // function of target, always co-occurring with target="_blank".
  const rel = isNewTab ? "noopener noreferrer" : undefined
  const hasLabel = children !== undefined && children !== null && children !== ""
  const iconOnly = !hasLabel && (leadingIcon !== undefined || trailingIcon !== undefined)

  return (
    <Button
      asChild
      variant={variant}
      size={size}
      tint={tint}
      className={className}
      ref={forwardedRef}
      onClick={onButtonClick}
    >
      <a
        href={href}
        target={target}
        rel={rel}
        aria-label={ariaLabel}
        aria-disabled={disabled || undefined}
        data-icon-only={iconOnly || undefined}
      >
        <PressableContent className="lq-button-content" leadingIcon={leadingIcon} trailingIcon={trailingIcon}>
          {children}
        </PressableContent>
        {/* External-link semantics (WAI-ARIA APG convention): a visually-hidden
            suffix folds into the computed accessible name without a visible
            change. */}
        {isNewTab ? <span className="lq-link-visually-hidden"> (opens in new tab)</span> : null}
      </a>
    </Button>
  )
}
