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
import { type MouseEvent, type ReactElement, type ReactNode, useRef } from "react"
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
  const ref = useRef<HTMLElement>(null)
  // Track the in-flight hover Animation so a rapid re-hover cancels the
  // prior pulse instead of stacking it. Avoids composite-ordering surprises
  // when the user moves the cursor in/out faster than --lq-duration-fast.
  const hoverAnimRef = useRef<Animation | null>(null)

  const {
    props: { className: glassClassName, ...glassAttrs },
  } = useGlass({ className })

  // Compose the internal ref (drives the WAAPI hover) with the consumer's ref
  // so both observe the rendered element — native <button> or asChild element.
  const setRef = (node: HTMLElement | null): void => {
    ref.current = node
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
    onClick?.(event as MouseEvent<HTMLButtonElement>)
  }

  const handleMouseEnter = () => {
    const el = ref.current
    /* v8 ignore next -- ref is always attached before a mouseenter can fire in the DOM; the null guard is unreachable under test */
    if (!el) return
    // Apple HIG: disabled controls show no interactive feedback; a busy
    // control suppresses affordance signals while the task is in flight.
    // CSS already blocks pointer-events on `:disabled`, but `loading` keeps
    // the button focusable and hoverable, so the JS path must gate too.
    if (loading || disabled) return
    // Honour prefers-reduced-motion: reduce. The CSS guard in styles.css
    // only collapses CSS transitions; a direct Element.animate() call
    // bypasses that media query, so the JS path needs its own check.
    // SSR-safe: matchMedia is only read after ref.current resolves, which
    // implies a browser document; guard `window` anyway for the jsdom path
    // and any future SSR-rendered hydration boundary.
    /* v8 ignore next -- the window/matchMedia existence guards never fail under jsdom or a browser; only the reduce-match branch is exercised */
    if (
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return
    }
    // Cancel any prior in-flight hover pulse so rapid in/out cursor motion
    // never stacks composite-ordering surprises onto the surface.
    hoverAnimRef.current?.cancel()
    // Inbound specular highlight pulse — a perceptible but subtle rise then
    // settle on the *highlight* layer (opacity), not the whole-surface
    // brightness. The CSS layer (styles.css) owns the sustained hover lift
    // via box-shadow + transform; this WAAPI call is the transient that
    // simulates the highlight raising. Duration mirrors `--lq-duration-fast`
    // (120ms CSSNumberish — not a CSS unit string).
    hoverAnimRef.current = el.animate([{ opacity: 1 }, { opacity: 0.94 }, { opacity: 1 }], {
      duration: 120,
      easing: "ease-out",
    })
  }

  const mergedClassName = ["lq-button", glassClassName].filter(Boolean).join(" ")

  // asChild (D4): merge the glass surface onto the consumer's element via Slot
  // instead of rendering a <button>. The consumer owns element semantics, so
  // Button does not stamp `type`/`disabled`/the spinner — only the visual
  // surface (class + data-glass-*), the variant/size hooks, and the hover
  // behaviour. The child supplies its own role (e.g. an <a> is a link).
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
        onMouseEnter={handleMouseEnter}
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
      onMouseEnter={handleMouseEnter}
      className={mergedClassName}
    >
      {loading && <span data-spinner role="status" aria-label="Loading" />}
      {/* Wrapped so the glass `.lq-glass > *` rule can lift the label above the
          ::before frost — a bare text node cannot be z-index'd, and the frost's
          backdrop-filter would otherwise blur the label (LQ-512). */}
      <span className="lq-button-label">{children}</span>
    </button>
  )
}
