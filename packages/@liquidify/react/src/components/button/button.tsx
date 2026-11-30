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
 * Phase 3 activation/ref migration: `docs/api-conventions.md` §1, §4.
 *
 * @example
 * ```tsx
 * <Button variant="borderedProminent" size="regular" onClick={handleSave}>Save changes</Button>
 * ```
 */
import { useGlass } from "@liquidify/glass"
import { GlassMorphBoundary, useGlassMorphSurface } from "@liquidify/motion/react"
import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  CSSProperties,
  FocusEvent,
  KeyboardEvent,
  MouseEvent,
  PointerEvent,
  ReactElement,
  ReactNode,
  Ref,
} from "react"
import type { SizedControlProps, SlottableProps, TintableControlProps } from "../../liquid-component-props"
import { requireText } from "../../shared/consumer-text"
import { useControlGroup } from "../../shared/control-group-context"
import { useMergedRefs } from "../../shared/merge-refs"
import { nativeAttributes } from "../../shared/native-attributes"
import { PressableSurface } from "../../shared/pressable-surface"
import { useButtonInteractions } from "../../shared/use-button-interactions"
import type { Size } from "../../sizing"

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
  | "translucent"

/**
 * Button role — the purpose of the action, **orthogonal** to {@link ButtonVariant}.
 * Mirrors SwiftUI `Button(role:)`; a role recolours the label (and, on prominent
 * variants, the fill) without changing the chrome. Omit for a neutral button.
 */
export type ButtonRole = "destructive" | "cancel"

/** The subset of the canonical size scale Button implements (ADR-0018). */
export type ButtonSize = Extract<Size, "small" | "regular" | "large">

/**
 * Props for the {@link Button} component — the **native** arm (`asChild` is
 * `false` or omitted; the default). See {@link ButtonAsChildProps} for the
 * `asChild` arm; the public {@link Button} component accepts either
 * (`ButtonProps | ButtonAnchorProps | ButtonAsChildProps`, discriminated by `as` / `asChild` —
 * charter §4 rule 3, `docs/api-conventions.md`).
 *
 * Extends {@link SizedControlProps} (the size axis) and
 * {@link TintableControlProps} (the restricted-palette `tint`) — Button is a
 * sized, tintable interactive control (ADR-0023). It inherits the surface
 * (`className`), Slot composition (`asChild`), and the forwarded `ref`, but —
 * like every control — exposes **no `material` / `perf`** (the glass material
 * is the component's own engine detail, not a consumer knob). Button adds its
 * own behaviour (activation, interaction state, `disabled`, `loading`), the `variant`
 * axis, and narrows `size` to the three sizes it ships.
 *
 * @remarks
 * By default the Button renders a native `<button type="button">`, and its
 * `ref` targets that element directly (`Ref<HTMLButtonElement>`, charter §4).
 * With {@link SlottableProps.asChild | asChild} it merges its glass surface
 * onto the single element child instead (D4 / Slot composition) — see
 * {@link ButtonAsChildProps}, whose `ref` / `onClick` follow the child's own
 * element type instead.
 *
 * `tint` is **orthogonal to `variant`**: `variant` chooses the surface
 * treatment; `tint` names the restricted system accent it draws.
 */
interface ButtonBaseProps
  extends SizedControlProps,
    TintableControlProps,
    SlottableProps,
    Omit<
      ButtonHTMLAttributes<HTMLButtonElement>,
      "style" | "role" | "color" | "children" | "className" | "onClick" | "dangerouslySetInnerHTML"
    > {
  /** Native root element. Defaults to button. */
  readonly as?: "button"
  /** Navigation belongs to the anchor arm. */
  readonly href?: never
  readonly target?: never
  /**
   * Optional visible content for the button. Supply its accessible name through
   * the required `aria-label`, including this visible action text.
   * Single line of text (or icon + text via `leadingIcon` / `trailingIcon` slots).
   *
   * children role: `label` (charter §8) — token parity (see spec.md § Tokens);
   * Button exposes no `labelProps` seam, unlike most `TextLabel`-backed
   * components (ADR-0028 rule 3).
   *
   * When {@link SlottableProps.asChild | asChild} is set, this must be the
   * single element to merge the glass surface onto (e.g. an `<a>`), not a text node.
   */
  readonly children?: ReactNode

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
   * - `translucent` — no SwiftUI `buttonStyle` analogue (see spec.md § Variants);
   *   a tint-accent capsule mixed toward transparent so the engine glass
   *   refracts through it, with a matching accent label.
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
   * When `true`, sets the native `disabled` attribute on the `<button>` element.
   * The button is removed from the tab order. Activation and new press/hover
   * observations are suppressed; active observations end with false. `aria-disabled` is NOT set — the native attribute
   * provides full-suppression semantics per the WAI-ARIA Button pattern (Shape
   * N, `docs/api-conventions.md` §3; see spec.md § Accessibility).
   *
   * With {@link SlottableProps.asChild | asChild} the native attribute is
   * unavailable on a non-form child (e.g. an `<a>`), so Button hard-suppresses
   * instead (Shape A, P0.B4): activation is cancelled (`preventDefault`, no
   * navigation, no activation callbacks — the Slot's `defaultPrevented`
   * cancellation also silences the child's own handler) and the root carries
   * `aria-disabled="true"`, STAYING focusable. In every mode the root is
   * stamped with `data-disabled` for the CSS fallback (`.lq-button[data-disabled]`).
   */
  readonly disabled?: boolean

  /**
   * When `true`, the button is in a loading state: `aria-busy="true"` is set,
   * a spinner indicator is rendered, and activation/new state observations
   * are suppressed. Active press/hover observations end with false.
   * The button remains focusable while loading (unlike `disabled`).
   */
  /** Consumer-owned status name when the built-in loading spinner is shown. */
  readonly loadingLabel?: string
  readonly loading?: boolean

  /**
   * Observes held state: true on primary pointer/key press, false on release or
   * cancellation. Leaving/re-entering while held reports false/true. This is
   * not the action callback; use onClick for completed activation.
   * Element blur ends observation without cancelling native pointer activation.
   * Disabled/loading prevents new observations and ends an active press.
   */
  readonly onPress?: (pressed: boolean) => void

  /**
   * Observes pointer entry/exit as true/false. Touch does not count as hover.
   * Disabled/loading prevents new observations and ends an active hover.
   * Observation does not alter the built-in hover styling.
   */
  readonly onHover?: (hovered: boolean) => void

  /**
   * Primary action callback, receiving the native React click event. Native
   * pointer, keyboard, assistive and programmatic activation share this path.
   * Suppressed while disabled/loading. Pointer cancellation, lost capture,
   * window blur, and keyboard focus loss cancel pending activation. Calling
   * preventDefault cancels navigation, the glass pop and the slotted child's
   * click handler; it does not undo prior held-state observations.
   */
  readonly onClick?: (event: MouseEvent<HTMLButtonElement>) => void

  /**
   * Optional leading glyph rendered before the label (e.g. an `<Icon>`).
   * Pairs with `trailingIcon` to frame the label on left and right.
   *
   * Every Button requires {@link ButtonProps."aria-label" | aria-label},
   * including icon-only controls. A caller may also supply
   * {@link ButtonProps."aria-labelledby" | aria-labelledby} with native naming
   * precedence. An icon-only button with no accessible name is not perceivable
   * to screen-reader users and violates WCAG 2.1 SC 1.1.1 (ADR-0019).
   */
  readonly leadingIcon?: ReactNode

  /**
   * Optional trailing glyph rendered after the label.
   * Pairs with `leadingIcon` to frame the label on left and right.
   *
   * Every Button requires {@link ButtonProps."aria-label" | aria-label},
   * including icon-only controls. A caller may also supply
   * {@link ButtonProps."aria-labelledby" | aria-labelledby} with native naming
   * precedence. An icon-only button with no accessible name is not perceivable
   * to screen-reader users and violates WCAG 2.1 SC 1.1.1 (ADR-0019).
   */
  readonly trailingIcon?: ReactNode

  /**
   * Required accessible name for every Button root, including visible-label,
   * anchor and `asChild` forms. Include the visible action text in this name.
   * Sets the native `aria-label` attribute on the rendered element.
   * `aria-labelledby` retains native naming precedence but does not replace
   * this required prop in the public TypeScript contract.
   */
  readonly "aria-label": string

  /**
   * Accessible name by reference — alternative to `aria-label`.
   * Sets the native `aria-labelledby` attribute on the rendered element.
   * Points to the `id` of another element that describes the button.
   * Useful when the label is already in the DOM and should be reused.
   */
  readonly "aria-labelledby"?: string

  /**
   * Discriminant (charter §4 rule 3): `false` or omitted renders the native
   * `<button>` arm ({@link ButtonProps}). Set `true` to switch to the
   * {@link ButtonAsChildProps} arm instead — merges the glass surface onto
   * the single element child (D4 / Slot composition) rather than rendering
   * its own root, so a Button can become a link or wrap another library's
   * element while keeping the glass look.
   *
   * @defaultValue `false`
   */
  readonly asChild?: false

  /**
   * Forwarded ref to the native `<button>` — the charter-documented ref
   * target for Button's native arm (`docs/api-conventions.md` §4).
   */
  readonly ref?: Ref<HTMLButtonElement>
}

interface ButtonIdleProps extends ButtonBaseProps {
  readonly loading?: false
}
interface ButtonLoadingProps extends ButtonBaseProps {
  readonly loading: boolean
  readonly loadingLabel: string
}
export type ButtonProps = ButtonIdleProps | ButtonLoadingProps

/**
 * Props for the {@link Button} component — the **`asChild`** arm (charter §4
 * rule 3). Identical to {@link ButtonProps} except `asChild` is pinned `true`
 * and the `ref` / `onClick` types follow the merged child's element instead
 * of the native `<button>`.
 *
 * @remarks
 * The consumer owns the merged element's semantics in this mode — Button
 * merges its glass surface (class, `data-*`, handlers, ref) onto its single
 * element child via {@link SlottableProps.asChild | asChild} (D4 / Slot
 * composition) instead of rendering its own root.
 */
export interface ButtonAsChildProps extends Omit<ButtonBaseProps, "asChild" | "ref" | "onClick" | "as"> {
  /** Pinned `true` — see {@link ButtonProps.asChild} for the native arm. */
  readonly asChild: true
  /** Slot composition and explicit root selection are mutually exclusive. */
  readonly as?: never

  /**
   * Forwarded ref to the merged child element (charter §4 rule 3: ref types
   * follow the `asChild` discriminant, not a widened common ancestor). The
   * concrete element type is whatever the consumer's child renders (e.g.
   * `HTMLAnchorElement` for an `<a>`); `HTMLElement` is the common bound.
   */
  readonly ref?: Ref<HTMLElement>

  /**
   * Primary action callback for the merged child. Calling preventDefault
   * cancels the child's own click handler and the glass pop. The event targets
   * the rendered child element, rather than assuming a native button.
   */
  readonly onClick?: (event: MouseEvent<HTMLElement>) => void
}

/** A native anchor with Button appearance and navigation-specific refs/events. */
interface ButtonAnchorBaseProps
  extends Omit<ButtonProps, keyof ButtonHTMLAttributes<HTMLButtonElement> | "as" | "ref" | "href" | "target">,
    Omit<
      AnchorHTMLAttributes<HTMLAnchorElement>,
      "style" | "role" | "color" | "children" | "className" | "dangerouslySetInnerHTML"
    > {
  readonly as: "a"
  readonly asChild?: false
  readonly href: string
  /** Required accessible name; native anchor attributes otherwise make it optional. */
  readonly "aria-label": string
  readonly ref?: Ref<HTMLAnchorElement>
  readonly children?: ReactNode
  readonly className?: string
  readonly role?: ButtonRole
  readonly disabled?: boolean
}

interface ButtonAnchorIdleProps extends ButtonAnchorBaseProps {
  readonly loading?: false
}
interface ButtonAnchorLoadingProps extends ButtonAnchorBaseProps {
  readonly loading: boolean
  readonly loadingLabel: string
}
export type ButtonAnchorProps = ButtonAnchorIdleProps | ButtonAnchorLoadingProps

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
 * `Element.animate()` (not WAAPI). The pop only arms for un-cancelled
 * activations — `event.preventDefault()` inside `onClick` suppresses it along
 * with navigation. Held-state observations are independent. All collapse under
 * `prefers-reduced-motion: reduce`.
 *
 * @param props - See {@link ButtonProps} (native arm) / {@link ButtonAsChildProps}
 * (`asChild` arm) — a discriminated union on `asChild` (charter §4 rule 3).
 *
 * @remarks
 * - Named export only (`export const Button`). No default export (ADR, biome).
 * - Styling tokens-only (ADR-0003). No raw px/rem/em literals in source.
 * - Glass surface via `useGlass()` from `\@liquidify/glass`.
 * - Activation: `onClick` is the primary action. Interaction observers do not
 *   change the built-in presentation.
 *
 * @example
 * ```tsx
 * <Button role="destructive" onClick={handleDelete}>Delete account</Button>
 * ```
 */
export const Button = ({
  children,
  variant: variantProp,
  role,
  size: sizeProp,
  tint: tintProp,
  disabled: disabledProp = false,
  loading = false,
  onClick,
  onPress,
  onHover,
  className,
  asChild = false,
  as = "button",
  href,
  target,
  ref: forwardedRef,
  leadingIcon,
  trailingIcon,
  loadingLabel,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  ...rest
}: ButtonProps | ButtonAsChildProps | ButtonAnchorProps): ReactElement => {
  requireText(ariaLabel, "Button.aria-label")
  const isNativeButton = !asChild && as === "button"
  const group = useControlGroup()
  const variant = variantProp ?? (group ? "plain" : "automatic")
  const size = sizeProp ?? group?.size ?? "regular"
  const tint = tintProp ?? group?.tint
  const disabled = disabledProp || (group?.disabled ?? false)
  const interactions = useButtonInteractions({ unavailable: disabled || loading, onPress, onHover })
  const morphRef = useGlassMorphSurface(
    forwardedRef as Ref<HTMLElement>,
    variant === "glassProminent" || variant === "borderedProminent" || variant === "translucent",
  )
  const rootRef = useMergedRefs(morphRef, interactions.ref)
  const {
    props: { className: glassClassName, ...glassAttrs },
  } = useGlass({
    className,
    // Idle interactive control → ground on the tighter "idle" elevation
    // (--lq-shadow-interactive-idle → ambient-1) instead of the engine default
    // (ambient-2). Overrides ONLY the elevation arm of the glass box-shadow
    // composite; the specular highlight and inset rim are untouched. The
    // value is a var() token, so the override stays ADR-0003 clean.
    style: { "--lq-glass-elevation": "var(--lq-shadow-interactive-idle)" } as CSSProperties,
  })

  // The native click remains the sole activation path in every rendering arm.
  const handleClick = (event: MouseEvent<HTMLElement>) => {
    if (disabled || loading || interactions.cancelClick(event)) {
      event.preventDefault()
      return
    }
    // `onClick` is typed per-arm on the public props (HTMLButtonElement native /
    // HTMLElement asChild); internally the discriminant has already been erased
    // by destructuring the props union, so the call is cast back to the shared
    // HTMLElement event this handler actually receives.
    ;(onClick as ((event: MouseEvent<HTMLElement>) => void) | undefined)?.(event)
    // Cancellation suppresses navigation/Slot activation and the glass pop.
    if (event.defaultPrevented) return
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
  }

  const mergedClassName = ["lq-button", glassClassName].filter(Boolean).join(" ")

  return (
    <GlassMorphBoundary>
      <PressableSurface
        {...glassAttrs}
        // Native attributes (including Slot-merged ARIA) precede owned semantics.
        {...nativeAttributes(rest)}
        as={as}
        href={as === "a" ? href : undefined}
        target={as === "a" ? target : undefined}
        asChild={asChild}
        ref={rootRef}
        type={isNativeButton ? ((rest.type as "button" | "submit" | "reset" | undefined) ?? "button") : undefined}
        data-variant={variant}
        data-role={role}
        data-size={size}
        data-tint={tint}
        // Always stamp data-disabled (P0.B4): `.lq-button:disabled` can never
        // match a non-form asChild root (e.g. an <a>), so CSS carries a
        // `.lq-button[data-disabled]` fallback keyed off this attribute.
        data-disabled={disabled || undefined}
        disabled={isNativeButton ? disabled : undefined}
        // In asChild mode the native attribute is unavailable, so expose the
        // disabled state to assistive tech via aria-disabled instead — the root
        // STAYS focusable in this shape (Shape A, docs/api-conventions.md §3).
        aria-disabled={!isNativeButton && disabled ? true : undefined}
        aria-busy={loading || undefined}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        onPointerDown={(event: PointerEvent<HTMLElement>) => {
          ;(rest.onPointerDown as ((event: PointerEvent<HTMLElement>) => void) | undefined)?.(event)
          interactions.pointerDown(event)
        }}
        onPointerEnter={(event: PointerEvent<HTMLElement>) => {
          ;(rest.onPointerEnter as ((event: PointerEvent<HTMLElement>) => void) | undefined)?.(event)
          interactions.pointerEnter(event)
        }}
        onPointerLeave={(event: PointerEvent<HTMLElement>) => {
          ;(rest.onPointerLeave as ((event: PointerEvent<HTMLElement>) => void) | undefined)?.(event)
          interactions.pointerLeave(event)
        }}
        onKeyDown={(event: KeyboardEvent<HTMLElement>) => {
          ;(rest.onKeyDown as ((event: KeyboardEvent<HTMLElement>) => void) | undefined)?.(event)
          interactions.keyDown(event)
        }}
        onBlur={(event: FocusEvent<HTMLElement>) => {
          ;(rest.onBlur as ((event: FocusEvent<HTMLElement>) => void) | undefined)?.(event)
          interactions.blur()
        }}
        onLostPointerCapture={(event: PointerEvent<HTMLElement>) => {
          ;(rest.onLostPointerCapture as ((event: PointerEvent<HTMLElement>) => void) | undefined)?.(event)
          interactions.lostPointerCapture(event)
        }}
        onClick={handleClick}
        className={mergedClassName}
        // Content row lifted above the glass glint; geometry in styles.css (.lq-button-content).
        contentClassName="lq-button-content"
        leadingIcon={leadingIcon}
        trailingIcon={trailingIcon}
        prefix={
          !asChild && loading ? (
            <span data-spinner role="status" aria-label={requireText(loadingLabel, "Button.loadingLabel")} />
          ) : undefined
        }
      >
        {children}
      </PressableSurface>
    </GlassMorphBoundary>
  )
}
