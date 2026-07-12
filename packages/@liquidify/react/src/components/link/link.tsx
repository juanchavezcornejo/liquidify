"use client"

/**
 * Link — the navigation/action surface of `\@liquidify/react`, and the shared
 * base {@link ShareLink} specialises. **Always renders a native `<a>`.**
 *
 * The web analogue of SwiftUI `Link(_:destination:)`. Its {@link
 * LinkProps.variant | variant} selects the *surface*, exactly as SwiftUI's
 * `buttonStyle` does — not the DOM element, which is always an anchor:
 *
 * - `"inline"` (**default**) — a Text-like inline link. No glass, no capsule,
 *   no size: an accent-coloured `<a>` that inherits the surrounding typography,
 *   so it drops cleanly into the middle of a `<Text>` run. This is the plain
 *   SwiftUI `Link` in a text context.
 * - the glass variants (`bordered`, `borderedProminent`, `glass`, … — the full
 *   {@link ButtonVariant} set) — the composed {@link Button}'s Liquid Glass
 *   surface merged onto the anchor via `asChild` (D4 / Slot composition), with
 *   the `size`, `leadingIcon` / `trailingIcon`, and press motion Button ships.
 *
 * Glass obligation (ADR-0012 / D3): Link owns no glass surface of its own — the
 * material is the composed {@link Button}'s `useGlass()` engine; Link never
 * calls `useGlass` directly. The only tokens Link owns are the inline `.lq-link`
 * surface (accent colour + focus ring).
 *
 * @remarks
 * Spec: LQ-721. `size` / `leadingIcon` / `trailingIcon` apply to the glass
 * variants only — the inline surface is bare text.
 *
 * @example
 * ```tsx
 * // Inline, inside a Text run (the default).
 * <Text>Read the <Link href="/docs">documentation</Link> first.</Text>
 * ```
 *
 * @example
 * ```tsx
 * // Glass button surface, with a size and an icon.
 * <Link href="https://developer.apple.com" variant="bordered" size="large" leadingIcon={<Icon name="safari" />}>
 *   Apple Developer
 * </Link>
 * ```
 */
import type { KeyboardEvent, MouseEvent, ReactElement, ReactNode, Ref } from "react"
import type { SizedControlProps, TintableControlProps } from "../../liquid-component-props"
import { PressableContent } from "../../shared/pressable-surface"
import "../../styles.css"
import { Button, type ButtonSize, type ButtonVariant } from "../button/button"

export type { ButtonSize, ButtonVariant, LiquidColor } from "../button/button"

/**
 * Link's surface vocabulary. `"inline"` (the default) is the Text-like inline
 * anchor; the remaining values are the full {@link ButtonVariant} set, each
 * rendering the composed Button's glass surface merged onto the `<a>`.
 */
export type LinkVariant = "inline" | ButtonVariant

/**
 * The web-only anchor `target` values Link recognises. `"_blank"` is the one
 * with behavioural consequences (auto `rel`, the visually-hidden "(opens in new
 * tab)" suffix); the rest pass through to the native anchor verbatim.
 */
export type LinkTarget = "_blank" | "_self" | "_parent" | "_top"

/**
 * Props for the {@link Link} component.
 *
 * Extends {@link SizedControlProps} & {@link TintableControlProps} — the size
 * axis (glass variants only) and the restricted-palette `tint`.
 */
export interface LinkProps extends SizedControlProps, TintableControlProps {
  /**
   * The destination URL — SwiftUI `Link(destination:)`. Rendered as the anchor's
   * native `href`. Optional: an action-only trigger (e.g. the surface
   * {@link ShareLink} composes) may omit it and drive the anchor via
   * {@link onClick} / {@link onPress}.
   */
  readonly href?: string

  /**
   * The visible content and accessible-name source — SwiftUI
   * `Link(_ title:, destination:)` (a string title) or the
   * `Link(destination:)` label-closure form (an arbitrary node). An icon-only
   * glass trigger (no visible text, only `leadingIcon` / `trailingIcon`)
   * **requires** an explicit
   * {@link LinkProps."aria-label" | aria-label} (WCAG 2.1 SC 1.1.1).
   */
  readonly children?: ReactNode

  /**
   * The surface — SwiftUI `buttonStyle`. `"inline"` (default) is the Text-like
   * inline link; the glass variants render the composed {@link Button}'s
   * surface. Link always renders a native `<a>` regardless.
   *
   * @defaultValue `"inline"`
   */
  readonly variant?: LinkVariant

  /**
   * Control size — the `small · regular · large` subset, forwarded to
   * {@link Button}. **Glass variants only**; ignored on the `"inline"` surface,
   * which inherits the surrounding text size.
   *
   * @defaultValue Button's own default (`"regular"`).
   */
  readonly size?: ButtonSize

  /**
   * Disables the control. A native anchor has no `disabled` attribute, so Link
   * marks the `<a>` `aria-disabled` and prevents its default navigation +
   * handlers.
   */
  readonly disabled?: boolean

  /** Leading glyph rendered before the label. **Glass variants only.** */
  readonly leadingIcon?: ReactNode

  /** Trailing glyph rendered after the label. **Glass variants only.** */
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
   * Click / activation handler — surfaced for analytics/interception (or, when
   * {@link href} is omitted, as the action itself). In navigation mode it fires
   * alongside navigation and does **not** call `preventDefault()` internally.
   */
  readonly onClick?: (event: MouseEvent<HTMLAnchorElement>) => void

  /**
   * Alternate spelling of {@link LinkProps.onClick | onClick}, matching the
   * `onPress` naming this package uses for row-level action closures. Both fire,
   * in order, when supplied.
   */
  readonly onPress?: (event: MouseEvent<HTMLAnchorElement>) => void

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
 * - Always a native `<a>`. The inline surface owns the `.lq-link` class; the
 *   glass surfaces own no tokens (every value is Button's, read through the
 *   `asChild` merge).
 */
export const Link = ({
  href,
  children,
  variant = "inline",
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
  const isNewTab = target === "_blank"
  // rel is never independently settable (security-critical, ADR-0017) — a pure
  // function of target, always co-occurring with target="_blank".
  const rel = isNewTab ? "noopener noreferrer" : undefined

  const handleClick = (event: MouseEvent<HTMLAnchorElement>): void => {
    if (disabled) {
      // A native anchor has no `disabled`; guard it here — prevent navigation +
      // suppress handlers.
      event.preventDefault()
      return
    }
    onClick?.(event)
    onPress?.(event)
  }

  const newTabSuffix = isNewTab ? (
    // External-link semantics (WAI-ARIA APG): a visually-hidden suffix folds
    // into the computed accessible name without a visible change.
    <span className="lq-link-visually-hidden"> (opens in new tab)</span>
  ) : null

  // Inline surface — the default. A Text-like anchor: no glass, no PressableSurface,
  // no size/icons. Inherits the surrounding typography via `.lq-link`.
  if (variant === "inline") {
    return (
      <a
        href={href}
        target={target}
        rel={rel}
        className={["lq-link", className].filter(Boolean).join(" ")}
        data-tint={tint}
        aria-label={ariaLabel}
        aria-disabled={disabled || undefined}
        ref={forwardedRef as Ref<HTMLAnchorElement>}
        onClick={handleClick}
      >
        {children}
        {newTabSuffix}
      </a>
    )
  }

  // Glass surface — the composed Button's material merged onto the <a> via
  // asChild. That Slot seam does not render Button's content row, so Link
  // assembles its own PressableContent (matching Button's `lq-button-content`
  // geometry) to carry the icon slots. `variant` is a ButtonVariant here.
  const hasLabel = children !== undefined && children !== null && children !== ""
  const iconOnly = !hasLabel && (leadingIcon !== undefined || trailingIcon !== undefined)
  // An action-only glass Link (no href, e.g. ShareLink) is not natively
  // focusable/operable as an anchor — make it a keyboard button.
  const isAction = href === undefined
  const handleKeyDown = isAction
    ? (event: KeyboardEvent<HTMLAnchorElement>): void => {
        if (disabled) return
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          event.currentTarget.click()
        }
      }
    : undefined

  // Button's onClick is typed to <button>; the asChild merge always lands it on
  // our <a>, so re-narrow at this one seam rather than threading a cast through Button.
  const onButtonClick = handleClick as unknown as (event: MouseEvent<HTMLButtonElement>) => void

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
        role={isAction ? "button" : undefined}
        tabIndex={isAction && !disabled ? 0 : undefined}
        aria-label={ariaLabel}
        aria-disabled={disabled || undefined}
        data-icon-only={iconOnly || undefined}
        onKeyDown={handleKeyDown}
      >
        <PressableContent className="lq-button-content" leadingIcon={leadingIcon} trailingIcon={trailingIcon}>
          {children}
        </PressableContent>
        {newTabSuffix}
      </a>
    </Button>
  )
}
