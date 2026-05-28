/**
 * Button — primary action surface of the `\@liquidify/react` package.
 *
 * Renders Apple's Liquid Glass material via the four-layer glass engine with
 * SwiftUI-grade fidelity across iOS 26, iPadOS 26, and macOS 26. Variants,
 * states, and sizes are expressed entirely via `var(--lq-*)` tokens resolved at
 * the CSS layer; the glass surface is composed by {@link useGlass}.
 *
 * @remarks
 * Spec: LQ-412 · Implementation: LQ-417 · Tests: LQ-416.
 *
 * @example
 * ```tsx
 * <Button variant="primary" size="md" onClick={handleSave}>Save changes</Button>
 * ```
 */
import { useGlass } from "@liquidify/glass"
import { type MouseEvent, type ReactElement, type ReactNode, useRef } from "react"
import "../../styles.css"

/** All supported button variants. */
export type ButtonVariant = "primary" | "secondary" | "tinted" | "destructive" | "plain"

/** All supported button sizes. */
export type ButtonSize = "sm" | "md" | "lg"

/**
 * Props for the {@link Button} component.
 *
 * @remarks
 * The Button component always renders a native `<button type="button">` element.
 * No polymorphic `as` prop is supported (see spec.md § Out of scope).
 */
export interface ButtonProps {
  /**
   * The visible label and accessible name for the button. Required.
   * Single line; icon slots are planned for IconButton (separate component).
   */
  readonly children: ReactNode

  /**
   * Visual variant of the button surface. Controls which `--lq-color-action-*`
   * tokens are applied via the `data-variant` attribute selector in CSS.
   *
   * @defaultValue `"primary"`
   */
  readonly variant?: ButtonVariant

  /**
   * Size of the button. Resolved to geometry via `data-size` attribute selectors
   * in `styles.css`, which compose min-height and padding from the shared
   * `--lq-space-*` scale and the label from `--lq-font-size-*` (see
   * `docs/components/button/token-vocabulary.md`).
   *
   * @defaultValue `"md"`
   */
  readonly size?: ButtonSize

  /**
   * When `true`, sets the native `disabled` attribute on the `<button>` element.
   * The button is removed from the tab order and all interaction is suppressed.
   * `aria-disabled` is NOT set — the native attribute provides full-suppression
   * semantics per the WAI-ARIA Button pattern (see spec.md § Accessibility).
   */
  readonly disabled?: boolean

  /**
   * When `true`, the button is in a loading state: `aria-busy="true"` is set,
   * a spinner indicator is rendered, and click handlers are suppressed.
   * The button remains focusable while loading (unlike `disabled`).
   */
  readonly loading?: boolean

  /**
   * Click handler. Suppressed automatically when `disabled` or `loading` is
   * `true`; consumers do not need to guard against those states themselves.
   */
  readonly onClick?: (event: MouseEvent<HTMLButtonElement>) => void

  /**
   * Optional additional CSS class name merged into the glass surface class.
   * Use this to apply component-level CSS overrides via `--lq-*` custom
   * properties as described in ADR-0004.
   */
  readonly className?: string
}

/**
 * Button — the primary action surface of `\@liquidify/react`.
 *
 * Renders a native `<button type="button">` wrapped in Apple's Liquid Glass
 * four-layer engine (highlight → refraction → tint → shadow). All sizing and
 * colour tokens are resolved via CSS attribute selectors on `data-variant` and
 * `data-size` — no raw units in source (ADR-0003).
 *
 * Hover schedules the highlight/refraction transition via the Web Animations API
 * (`Element.prototype.animate`). Duration matches the spec ceiling for
 * `--lq-duration-fast` (≤120ms). `prefers-reduced-motion: reduce` is honoured
 * twice: the CSS layer collapses `.lq-button` transitions to none, and
 * `handleMouseEnter` checks `matchMedia("(prefers-reduced-motion: reduce)")`
 * before scheduling the WAAPI pulse — CSS guards cannot reach a direct
 * `Element.animate()` call, so the JS path needs its own gate.
 *
 * @param props - See {@link ButtonProps}.
 *
 * @remarks
 * - Named export only (`export const Button`). No default export (ADR, biome).
 * - Styling tokens-only (ADR-0003). No raw px/rem/em literals in source.
 * - Glass surface via `useGlass()` from `\@liquidify/glass`.
 *
 * @example
 * ```tsx
 * <Button variant="destructive" onClick={handleDelete}>Delete account</Button>
 * ```
 */
export const Button = ({
  children,
  variant = "primary",
  size = "md",
  disabled = false,
  loading = false,
  onClick,
  className,
}: ButtonProps): ReactElement => {
  const ref = useRef<HTMLButtonElement>(null)

  const { props: glassProps } = useGlass({ className })

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (loading) {
      event.preventDefault()
      return
    }
    onClick?.(event)
  }

  const handleMouseEnter = () => {
    const el = ref.current
    if (!el) return
    // Honour prefers-reduced-motion: reduce. The CSS guard in styles.css
    // only collapses CSS transitions; a direct Element.animate() call
    // bypasses that media query, so the JS path needs its own check.
    // SSR-safe: matchMedia is only read after ref.current resolves, which
    // implies a browser document; guard `window` anyway for the jsdom path
    // and any future SSR-rendered hydration boundary.
    if (
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return
    }
    // Hover lift via the Web Animations API — a real specular pulse the
    // user can perceive (filter brightens then settles). styles.css owns the
    // sustained :hover:not(:disabled) brightness; this is the inbound
    // transient. Duration mirrors the `--lq-duration-fast` ceiling (120ms
    // CSSNumberish — not a CSS unit string).
    el.animate([{ filter: "brightness(1)" }, { filter: "brightness(1.16)" }, { filter: "brightness(1.08)" }], {
      duration: 120,
      easing: "ease-out",
    })
  }

  return (
    <button
      ref={ref}
      type="button"
      data-variant={variant}
      data-size={size}
      disabled={disabled}
      aria-busy={loading ? "true" : undefined}
      onClick={handleClick}
      onMouseEnter={handleMouseEnter}
      {...glassProps}
      className={`lq-button ${glassProps.className}`}
    >
      {loading && <span data-spinner role="status" aria-label="Loading" />}
      {children}
    </button>
  )
}
