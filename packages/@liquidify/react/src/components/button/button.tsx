"use client"

/**
 * Button — primary action surface of the `\@liquidify/react` package.
 *
 * Renders Apple's Liquid Glass material via the CSS/SVG glass engine
 * (ADR-0011). Variants, states, and sizes are expressed entirely via
 * `var(--lq-*)` tokens resolved at the CSS layer; the glass surface is
 * composed by {@link useGlass}.
 *
 * @remarks
 * Spec: LQ-412 · Implementation: LQ-417 · Tests: LQ-416 · era-two API: LQ-521.
 *
 * @example
 * ```tsx
 * <Button variant="primary" size="regular" onClick={handleSave}>Save changes</Button>
 * ```
 */
import { type GlassMaterial, type GlassPerf, useGlass } from "@liquidify/glass"
import { type MouseEvent, type ReactElement, type ReactNode, type Ref, useRef } from "react"
import { Slot } from "../../slot"
import "../../styles.css"

export type { GlassMaterial, GlassPerf } from "@liquidify/glass"

/** All supported button variants. */
export type ButtonVariant = "primary" | "secondary" | "tinted" | "destructive" | "plain"

/** All supported button sizes. */
export type ButtonSize = "small" | "regular" | "large"

/**
 * Props for the {@link Button} component.
 *
 * @remarks
 * By default the Button renders a native `<button type="button">`. With
 * {@link ButtonProps.asChild} it merges its glass surface onto the single
 * element child instead (D4 / Slot composition), so a Button can become a
 * link or wrap another library's element while keeping the glass look.
 */
export interface ButtonProps {
  /**
   * The visible label and accessible name for the button. Required.
   * Single line; icon slots are planned for IconButton (separate component).
   *
   * When {@link ButtonProps.asChild} is set, this must be the single element
   * to merge the glass surface onto (e.g. an `<a>`), not a text node.
   */
  readonly children: ReactNode

  /**
   * Radix-style Slot composition (D4, §24.11). When `true`, the Button does
   * not render its own `<button>`; instead it merges its glass surface props
   * (class, `data-glass-*`, handlers, ref) onto the single element child.
   * Use it to render the action as a link or onto another component's root.
   *
   * The consumer owns the element semantics in this mode — Button does not
   * stamp `type="button"`, `disabled`, or the loading spinner, since the
   * child may not be a `<button>`.
   *
   * @defaultValue `false`
   */
  readonly asChild?: boolean

  /**
   * Forwarded ref to the rendered element — the native `<button>`, or the
   * merged child element when {@link ButtonProps.asChild} is set.
   */
  readonly ref?: Ref<HTMLElement>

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
   * @defaultValue `"regular"`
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

  /**
   * Material of the glass surface — `frosted · regular · clear` (§24.5).
   * Forwarded to {@link useGlass}, which resolves the chain
   * `prop ?? <Material default> ?? "regular"`, so a bare Button inherits the
   * enclosing provider default.
   *
   * @defaultValue enclosing `<Material default>`, else `"regular"`
   */
  readonly material?: GlassMaterial

  /**
   * Perf budget of the glass surface (ADR-0006/0007). Forwarded to
   * {@link useGlass} as `data-glass-perf`; `"high"` opts this surface into the
   * edge-lensing filter. When omitted, derives from the enclosing
   * `<Backdrop type>` (§24.6) — the same chain a `GlassPrimitive` follows.
   *
   * @defaultValue derived from `<Backdrop type>`, else `"low"`
   */
  readonly perf?: GlassPerf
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
  size = "regular",
  disabled = false,
  loading = false,
  onClick,
  className,
  material,
  perf,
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
  } = useGlass({ className, material, perf })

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
    /* v8 ignore next */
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
    /* v8 ignore next */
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
        data-size={size}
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
      data-size={size}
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
