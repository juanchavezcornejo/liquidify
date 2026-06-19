"use client"

/**
 * Button — primary action surface of the `\@liquidify/react` package.
 *
 * Renders Apple's Liquid Glass material via the CSS/SVG glass engine
 * (ADR-0009). Variants, states, and sizes are expressed entirely via
 * `var(--lq-*)` tokens resolved at the CSS layer; the glass surface is
 * composed by {@link useGlass}.
 *
 * @remarks
 * Spec: LQ-412 · Implementation: LQ-417 · Tests: LQ-416 · API: LQ-521.
 *
 * @example
 * ```tsx
 * <Button variant="borderedProminent" size="regular" onClick={handleSave}>Save changes</Button>
 * ```
 */
import { useGlass } from "@liquidify/glass"
import type { MouseEvent, ReactElement, ReactNode } from "react"
import type { LiquidColor, SizedControlProps, TintableControlProps } from "../../liquid-component-props"
import { Slot } from "../../slot"
import "../../styles.css"

export type { LiquidColor, SizedControlProps, TintableControlProps } from "../../liquid-component-props"

/**
 * All supported button variants — one per SwiftUI `buttonStyle`, names kept 1:1
 * with Apple (`~/Projects/demo-app` ButtonDemo "Styles" section).
 */
export type ButtonVariant =
  | "automatic"
  | "plain"
  | "bordered"
  | "borderedProminent"
  | "borderless"
  | "glass"
  | "glassProminent"

/**
 * Button role — the purpose of the action, **orthogonal** to {@link ButtonVariant}.
 * Mirrors SwiftUI `Button(role:)`; a role recolours the label (and, on prominent
 * variants, the fill) without changing the chrome. Omit for a neutral button.
 */
export type ButtonRole = "destructive" | "cancel"

/** The subset of the canonical size scale Button implements (ADR-0018). */
export type ButtonSize = "small" | "regular" | "large"

/**
 * Props for the {@link Button} component.
 *
 * Extends {@link SizedControlProps} (the size axis) and
 * {@link TintableControlProps} (the restricted-palette `tint`) — Button is a
 * sized, tintable interactive control (ADR-0023). It inherits the surface
 * (`className`), Slot composition (`asChild`), and the forwarded `ref`, but —
 * like every control — exposes **no `material` / `perf`** (the glass material
 * is the component's own engine detail, not a consumer knob). Button adds its
 * own behaviour (`onClick`, `disabled`, `loading`), the `variant` axis, and
 * narrows `size` to the three sizes it ships.
 *
 * @remarks
 * By default the Button renders a native `<button type="button">`. With
 * {@link SizedControlProps.asChild | asChild} it merges its glass surface onto
 * the single element child instead (D4 / Slot composition), so a Button can
 * become a link or wrap another library's element while keeping the glass look.
 *
 * `tint` is **orthogonal to `variant`**: `variant` chooses the surface
 * treatment; `tint` names the restricted system accent it draws.
 */
export interface ButtonProps extends SizedControlProps, TintableControlProps {
  /**
   * The visible label and accessible name for the button. Required.
   * Single line; icon slots are planned for IconButton (separate component).
   *
   * When {@link SizedControlProps.asChild | asChild} is set, this must be the
   * single element to merge the glass surface onto (e.g. an `<a>`), not a text node.
   */
  readonly children: ReactNode

  /**
   * Visual variant of the button surface — the SwiftUI `buttonStyle`, surfaced
   * as the `data-variant` attribute and resolved to chrome + label colour in CSS.
   *
   * - `automatic` — context default; text-only, system-blue label, no capsule.
   * - `plain` — text-only, no capsule; label is the **default label colour**
   *   (black in light / white in dark).
   * - `bordered` — frosted Liquid-Glass capsule that refracts the backdrop;
   *   system-blue label.
   * - `borderedProminent` — solid systemBlue fill, white label.
   * - `borderless` — text-only, no capsule; system-blue label.
   * - `glass` — live Liquid-Glass capsule refracting the backdrop; blue label.
   * - `glassProminent` — solid tint fill with a prominent Liquid-Glass specular edge.
   *
   * @defaultValue `"automatic"`
   */
  readonly variant?: ButtonVariant

  /**
   * The button's {@link ButtonRole | role} — its purpose, **orthogonal** to
   * {@link ButtonProps.variant | variant} (SwiftUI `Button(role:)`). Surfaced as
   * `data-role` (a styling hook only — never the DOM `role` attribute, which would
   * clobber the implicit `button` role). Omit for a neutral button.
   *
   * - `destructive` — irreversible / data-loss action; red label (red fill on the
   *   prominent variants).
   * - `cancel` — dismisses without committing; rendered like a neutral button.
   */
  readonly role?: ButtonRole

  /**
   * Size of the button — the `small · regular · large` subset of the canonical
   * {@link SizedControlProps.size | size scale}. Resolved to geometry via
   * `data-size` attribute selectors in `styles.css`, which compose min-height
   * and padding from the shared `--lq-space-*` scale and the label from
   * `--lq-font-size-*` (see `docs/components/button/token-vocabulary.md`).
   *
   * @defaultValue `"regular"`
   */
  readonly size?: ButtonSize

  /**
   * System-accent of the button (the SwiftUI `.tint(_:)` analogue), drawn from
   * the restricted {@link LiquidColor} palette (ADR-0024). Distinct from
   * {@link ButtonProps.variant}: a `tinted` or `plain` button recolours its
   * accent from this without changing variant. Surfaced as `data-tint`; absent
   * when unset, in which case the `variant` colours stand.
   */
  readonly tint?: LiquidColor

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
}

/**
 * Button — the primary action surface of `\@liquidify/react`.
 *
 * Renders a native `<button type="button">` wrapped in Apple's Liquid Glass
 * four-layer engine (highlight → refraction → tint → shadow). All sizing and
 * colour tokens are resolved via CSS attribute selectors on `data-variant` and
 * `data-size` — no raw units in source (ADR-0003).
 *
 * Interaction motion is CSS-driven (`styles.css`): hover scales by
 * `--lq-motion-hover-scale`, press runs the "clear fade" (fill + label fade
 * toward transparent by `--lq-motion-press-clarity`), and the keyboard focus
 * ring eases via the base `box-shadow` transition. The `glass` /
 * `glassProminent` variants add a one-shot click "pop" — a
 * `--lq-motion-press-scale` swell: the click handler toggles a `data-pop`
 * attribute that drives a CSS `@keyframes`, so the component still schedules no
 * `Element.animate()` (not WAAPI). All collapse under
 * `prefers-reduced-motion: reduce`.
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
 * <Button role="destructive" onClick={handleDelete}>Delete account</Button>
 * ```
 */
export const Button = ({
  children,
  variant = "automatic",
  role,
  size = "regular",
  tint,
  disabled = false,
  loading = false,
  onClick,
  className,
  asChild = false,
  ref: forwardedRef,
}: ButtonProps): ReactElement => {
  const {
    props: { className: glassClassName, ...glassAttrs },
  } = useGlass({ className })

  // Forward the consumer's ref to the rendered element (native <button> or the
  // asChild element). Callback form so a Ref<HTMLElement> composes with the
  // element's own ref type without an invariance clash.
  const setRef = (node: HTMLElement | null): void => {
    if (typeof forwardedRef === "function") forwardedRef(node)
    else if (forwardedRef !== null && forwardedRef !== undefined) {
      ;(forwardedRef as { current: HTMLElement | null }).current = node
    }
  }

  const handleClick = (event: MouseEvent<HTMLElement>) => {
    if (loading) {
      event.preventDefault()
      return
    }
    // Glass click "pop" — fire the one-shot swell on the glass variants only.
    // remove → force reflow → re-add `data-pop` so the CSS @keyframes restarts
    // on every click (including rapid repeats); the keyframe ends at scale: 1,
    // so the lingering attribute is harmless. Not WAAPI — no Element.animate().
    if (variant === "glass" || variant === "glassProminent") {
      const el = event.currentTarget
      el.removeAttribute("data-pop")
      el.getBoundingClientRect() // force reflow so the pop restarts on every click
      el.setAttribute("data-pop", "")
    }
    onClick?.(event as MouseEvent<HTMLButtonElement>)
  }

  const mergedClassName = ["lq-button", glassClassName].filter(Boolean).join(" ")

  // asChild (D4): merge the glass surface onto the consumer's element via Slot
  // instead of rendering a <button>. The consumer owns element semantics, so
  // Button does not stamp `type`/`disabled`/the spinner — only the visual
  // surface (class + data-glass-*) and the variant/size/role hooks. The child
  // supplies its own element semantics (e.g. an <a> is a link).
  if (asChild) {
    return (
      <Slot
        {...glassAttrs}
        ref={setRef}
        data-variant={variant}
        data-role={role}
        data-size={size}
        data-tint={tint}
        aria-busy={loading || undefined}
        onClick={handleClick}
        className={mergedClassName}
      >
        {children}
      </Slot>
    )
  }

  // Glass surface props (className, data-attrs, etc.) are spread FIRST so
  // explicit component contract (type, onClick, disabled, aria-busy, refs)
  // wins. Order matters: a future glass-engine change that returns any
  // overlapping key would otherwise silently clobber the button contract.
  return (
    <button
      {...glassAttrs}
      ref={setRef}
      type="button"
      data-variant={variant}
      data-role={role}
      data-size={size}
      data-tint={tint}
      disabled={disabled}
      aria-busy={loading || undefined}
      onClick={handleClick}
      className={mergedClassName}
    >
      {loading && <span data-spinner role="status" aria-label="Loading" />}
      {/* Normalized content slot — holds whatever the button is given (text, an
          icon, or both) as one lifted flex row. Wrapped so the glass
          `.lq-glass > *` rule can promote the content above the material — a bare
          text node cannot be z-index'd and would render under the surface glint
          (LQ-512). The wrapper's flex + gap give consistent icon↔label layout. */}
      <span className="lq-button-content">{children}</span>
    </button>
  )
}
