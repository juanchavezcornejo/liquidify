"use client"

/**
 * Link — the navigation/action surface of `\@liquidify/react`, and the shared
 * base {@link ShareLink} specialises.
 *
 * The web analogue of SwiftUI `Link(_:destination:)`. Its {@link
 * LinkProps.variant | variant} selects the *surface* (exactly as SwiftUI's
 * `buttonStyle` does); the *root element* follows semantics — an `<a>` when it
 * navigates, a native `<button>` when it acts. `LinkProps` is a **discriminated
 * union on `href`** (charter `docs/api-conventions.md` §4 rule 3): {@link
 * LinkNavigationProps} (an `<a>`, navigates) vs {@link LinkActionProps} (a
 * `<button>`, acts) — `ref`, the `onClick` event type, and the anchor-only
 * `target` all follow that discriminant.
 *
 * - `"inline"` (**default**) — a Text-like inline link. No glass, no capsule,
 *   no size: an accent-coloured `<a>` that inherits the surrounding typography,
 *   so it drops cleanly into the middle of a `<Text>` run. This is the plain
 *   SwiftUI `Link` in a text context.
 * - the glass variants (`bordered`, `borderedProminent`, `glass`, … — the full
 *   {@link ButtonVariant} set) — the composed {@link Button}'s Liquid Glass
 *   surface, with the `size`, `leadingIcon` / `trailingIcon`, and press motion
 *   Button ships. **With an `href`** it navigates, so the surface is merged onto
 *   an `<a>` via `asChild`; **without an `href`** it is an action, so the root is
 *   a native `<button>` (the shape ShareLink composes for its share).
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
 * <Text>Read the <Link href="/docs" aria-label="documentation">documentation</Link> first.</Text>
 * ```
 *
 * @example
 * ```tsx
 * // Glass button surface, with a size and an icon.
 * <Link href="https://developer.apple.com" aria-label="Apple Developer" variant="bordered" size="large">
 *   Apple Developer
 * </Link>
 * ```
 */
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, MouseEvent, ReactElement, ReactNode, Ref } from "react"
import type { SizedControlProps, TintableControlProps } from "../../liquid-component-props"
import { useControlGroup } from "../../shared/control-group-context"
import { nativeAttributes } from "../../shared/native-attributes"
import { hasPressableLabel, PressableContent } from "../../shared/pressable-surface"
import { withoutButtonObservations } from "../../shared/use-button-interactions"
import { Button, type ButtonSize, type ButtonVariant } from "../button/button"

export type { ButtonSize, ButtonVariant, LiquidColor } from "../button/button"

/**
 * Link's surface vocabulary. `"inline"` (the default) is the Text-like inline
 * anchor; the remaining values are the full {@link ButtonVariant} set, each
 * rendering the composed Button's glass surface (merged onto an `<a>` when it
 * navigates, or a native `<button>` when it acts).
 */
export type LinkVariant = "inline" | ButtonVariant

/**
 * The web-only anchor `target` values Link recognises. `"_blank"` is the one
 * with behavioural consequences (automatic secure `rel` and an optional caller-owned
 * `newTabLabel` notice); the rest pass through to the native anchor verbatim.
 */
export type LinkTarget = "_blank" | "_self" | "_parent" | "_top"

/**
 * Props shared by both {@link LinkNavigationProps} and {@link LinkActionProps}
 * — every axis that means the same thing regardless of mode. Deliberately
 * excludes `href` / `target` / `onClick`, which follow the `href` discriminant
 * (charter `docs/api-conventions.md` §4 rule 3): each arm re-declares those with
 * its own element-specific types.
 */
interface LinkCommonProps {
  /**
   * The visible content and accessible-name source — SwiftUI
   * `Link(_ title:, destination:)` (a string title) or the
   * `Link(destination:)` label-closure form (an arbitrary node). An icon-only
   * glass trigger (no visible text, only `leadingIcon` / `trailingIcon`)
   * **requires** an explicit
   * {@link LinkCommonProps."aria-label" | aria-label} (WCAG 2.1 SC 1.1.1).
   *
   * children role: `label` (token parity — Link's text renders through Button;
   * no `labelProps` seam, per ADR-0028 rule 3 / charter §2 rule 5).
   */
  readonly children?: ReactNode

  /**
   * The surface — SwiftUI `buttonStyle`. `"inline"` (default) is the Text-like
   * inline link; the glass variants render the composed {@link Button}'s
   * surface. Orthogonal to the root element, which follows the `href`
   * discriminant (an `<a>` to navigate, a `<button>` to act).
   *
   * @defaultValue `"inline"`
   */
  readonly variant?: LinkVariant

  /**
   * Disables the control. Shape N (action `<button>`): native `disabled` +
   * `data-disabled`, no `aria-disabled`. Shape A (any `<a>` mode — inline, or a
   * glass variant with `href`): `aria-disabled="true"` + `data-disabled` + hard
   * suppression (navigation prevented, click callbacks suppressed, hover /
   * press motion suppressed via `[data-disabled] { pointer-events: none }`) —
   * the element **stays focusable** so assistive tech can perceive it
   * (`docs/api-conventions.md` §3).
   */
  readonly disabled?: boolean

  /** Leading glyph rendered before the label. **Glass variants only.** */
  readonly leadingIcon?: ReactNode

  /** Trailing glyph rendered after the label. **Glass variants only.** */
  readonly trailingIcon?: ReactNode

  /** Required accessible name, including the visible action or destination text. */
  readonly "aria-label": string
}

/**
 * Link in **navigation mode** — `href` is present, so the root is a native
 * `<a href>` (the inline surface, or a glass variant merged via Button's
 * `asChild`). `ref` and `onClick`'s event type target `HTMLAnchorElement`.
 */
export interface LinkNavigationProps
  extends SizedControlProps<HTMLAnchorElement>,
    TintableControlProps<HTMLAnchorElement>,
    LinkCommonProps,
    Omit<
      AnchorHTMLAttributes<HTMLAnchorElement>,
      | keyof LinkCommonProps
      | "style"
      | "color"
      | "children"
      | "className"
      | "onClick"
      | "target"
      | "rel"
      | "dangerouslySetInnerHTML"
    > {
  /**
   * The destination URL — SwiftUI `Link(destination:)`. Rendered as the
   * anchor's native `href`.
   */
  readonly as?: "a"
  readonly href: string

  /**
   * Control size — the `small · regular · large` subset, forwarded to
   * {@link Button}. **Glass variants only**; ignored on the `"inline"` surface,
   * which inherits the surrounding text size. Narrows the inherited
   * {@link SizedControlProps} `size` axis to the three sizes the glass surface
   * ships — the truthful `ButtonSize` re-export (charter §7 rule 4, the
   * composition-wrapper exception: Link may not mint its own `Extract`).
   *
   * @defaultValue Button's own default (`"regular"`).
   */
  readonly size?: ButtonSize

  /**
   * New-tab vs same-tab navigation (web-only; SwiftUI's `openURL` has no "new
   * window" concept). `"_blank"` opens a new browsing context, auto-adds
   * `rel="noopener noreferrer"` (never independently settable). Supply
   * {@link LinkNavigationProps.newTabLabel | newTabLabel} to announce the new
   * browsing context. Caller-supplied `aria-labelledby` retains naming precedence.
   *
   * @defaultValue same-tab (no `target` attribute)
   */
  readonly target?: LinkTarget

  /**
   * Caller-localized new-tab notice, used only with `target="_blank"`. Trimmed
   * text is appended to a nonempty `aria-label` unless already present, or
   * rendered as a visually hidden suffix for content-based naming. Supply any
   * punctuation as part of the string. `aria-labelledby` keeps native precedence.
   * Omitted, empty, and whitespace-only values add no automatic announcement.
   * @defaultValue undefined
   */
  readonly newTabLabel?: string

  /** Runs once on activation with the native click event. preventDefault() cancels default effects. */
  readonly onClick?: (event: MouseEvent<HTMLAnchorElement>) => void
}

/**
 * Link in **action mode** — no `href` (e.g. the surface {@link ShareLink}
 * composes for its share), so the root is a native `<button>`. `ref` and
 * `onClick`'s event type target `HTMLButtonElement`; anchor-only props
 * (`href` / `target`) are excluded, not merely unused.
 */
export interface LinkActionProps
  extends SizedControlProps<HTMLButtonElement>,
    TintableControlProps<HTMLButtonElement>,
    LinkCommonProps,
    Omit<
      ButtonHTMLAttributes<HTMLButtonElement>,
      keyof LinkCommonProps | "style" | "color" | "children" | "className" | "onClick" | "dangerouslySetInnerHTML"
    > {
  /** Absent in action mode — an action has no destination. */
  readonly as?: "button"
  readonly href?: undefined

  /**
   * Control size — the `small · regular · large` subset, forwarded to
   * {@link Button}. Narrows the inherited {@link SizedControlProps} `size` axis
   * to the three sizes the glass surface ships — the truthful `ButtonSize`
   * re-export (charter §7 rule 4).
   *
   * @defaultValue Button's own default (`"regular"`).
   */
  readonly size?: ButtonSize

  /** Absent in action mode — `target` is an anchor-only axis. */
  readonly target?: undefined

  /** New-tab announcements belong to navigation mode. */
  readonly newTabLabel?: never

  /** Runs once on activation with the native click event. preventDefault() cancels default effects. */
  readonly onClick?: (event: MouseEvent<HTMLButtonElement>) => void
}

/**
 * Props for the {@link Link} component — a discriminated union on `href`
 * (charter `docs/api-conventions.md` §4 rule 3 / §6 rule 2): {@link
 * LinkNavigationProps} when present, {@link LinkActionProps} when absent.
 */
export type LinkProps = LinkNavigationProps | LinkActionProps

/** Builds the disabled-aware native click handler for each concrete Link element. */
function makeHandleClick<T extends HTMLElement>(
  disabled: boolean,
  onClick: ((event: MouseEvent<T>) => void) | undefined,
): (event: MouseEvent<T>) => void {
  return (event) => {
    if (disabled) {
      // A native anchor has no `disabled`; guard it here — prevent navigation +
      // suppress handlers. (The action <button> also carries native `disabled`.)
      event.preventDefault()
      return
    }
    onClick?.(event)
  }
}

type GlassActionLinkProps = Pick<
  LinkActionProps,
  | "children"
  | "size"
  | "tint"
  | "disabled"
  | "leadingIcon"
  | "trailingIcon"
  | "className"
  | "ref"
  | "onClick"
  | "aria-label"
> & {
  readonly variant: ButtonVariant
  readonly nativeProps: ButtonHTMLAttributes<HTMLButtonElement>
}

/** Keep native button semantics separate from Button's visual-purpose role. */
function GlassActionLink({
  children,
  variant,
  size,
  tint,
  disabled = false,
  leadingIcon,
  trailingIcon,
  className,
  ref,
  onClick,
  "aria-label": ariaLabel,
  nativeProps,
}: GlassActionLinkProps): ReactElement {
  const group = useControlGroup()
  const unavailable = disabled || (group?.disabled ?? false)
  const { role: nativeRole, ...buttonProps } = nativeProps
  const iconOnly = !hasPressableLabel(children) && (leadingIcon !== undefined || trailingIcon !== undefined)
  return (
    <Button
      {...(buttonProps as Omit<
        ButtonHTMLAttributes<HTMLButtonElement>,
        "style" | "role" | "color" | "dangerouslySetInnerHTML"
      >)}
      asChild
      variant={variant}
      size={size}
      tint={tint}
      disabled={unavailable}
      className={className}
      ref={ref as Ref<HTMLElement>}
      onClick={onClick as ((event: MouseEvent<HTMLElement>) => void) | undefined}
      aria-label={ariaLabel}
    >
      <button
        role={nativeRole}
        type={nativeProps.type ?? "button"}
        disabled={unavailable}
        // biome-ignore lint/a11y/useValidAriaValues: Native button disabling supersedes the composed ARIA state.
        aria-disabled={undefined}
        data-icon-only={iconOnly || undefined}
      >
        <PressableContent className="lq-button-content" leadingIcon={leadingIcon} trailingIcon={trailingIcon}>
          {children}
        </PressableContent>
      </button>
    </Button>
  )
}

/**
 * Link — the navigation/action surface of `\@liquidify/react`.
 *
 * @param props - See {@link LinkProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR, biome).
 * - Root element follows the `href` discriminant: an `<a>` when it navigates
 *   (inline or glass with `href` — {@link LinkNavigationProps}), a native
 *   `<button>` when it acts (inline or glass without `href` — {@link LinkActionProps}). The inline surface owns the `.lq-link` class; the glass
 *   surfaces own no tokens (every value is Button's).
 */
export const Link = ({
  children,
  variant = "inline",
  size,
  tint,
  disabled = false,
  leadingIcon,
  trailingIcon,
  className,
  ref: forwardedRef,
  "aria-label": ariaLabel,
  href,
  as: _as,
  target,
  newTabLabel,
  onClick,
  ...rest
}: LinkProps): ReactElement => {
  // Forward native attributes before component-owned semantics and handlers.
  const passthrough = withoutButtonObservations(nativeAttributes(rest))
  const isNewTab = target === "_blank"
  const newTabAnnouncement = newTabLabel?.trim()
  // aria-label owns explicit naming; hidden content is reserved for content-based naming.
  // Keep caller-owned aria-labelledby precedence, and do not duplicate a notice
  // already supplied by the caller. Empty labels retain content-based naming.
  const navigationLabel =
    isNewTab &&
    newTabAnnouncement &&
    ariaLabel !== undefined &&
    ariaLabel.trim() !== "" &&
    !ariaLabel.includes(newTabAnnouncement)
      ? `${ariaLabel} ${newTabAnnouncement}`
      : ariaLabel
  // rel is never independently settable (security-critical, ADR-0017) — a pure
  // function of target, always co-occurring with target="_blank".
  const rel = isNewTab ? "noopener noreferrer" : undefined

  const newTabSuffix =
    isNewTab && newTabAnnouncement && !ariaLabel?.trim() ? (
      // External-link semantics (WAI-ARIA APG): a visually-hidden suffix folds
      // into the computed accessible name without a visible change. The separating
      // space is a text node BEFORE the span, not the span's leading character:
      // the accessible-name algorithm trims each element's own leading/trailing
      // whitespace, so a space inside the span is dropped from the flattened name
      // ("Apple Developer(opens in new tab)"). As a sibling text node it survives
      // the concatenation, and because the span is `position:absolute` (out of
      // flow) the space collapses as trailing whitespace — no visible change.
      <>
        {" "}
        <span className="lq-link-visually-hidden">{newTabAnnouncement}</span>
      </>
    ) : null

  // Inline surface — the default. A Text-like anchor: no glass, no PressableSurface,
  // no size/icons. Inherits the surrounding typography via `.lq-link`. Checked
  // FIRST (independent of `href`) so `variant` narrows away from `"inline"` for
  // every branch below — the composed Button only ever sees a `ButtonVariant`.
  if (variant === "inline" && href === undefined) {
    return (
      <button
        {...(passthrough as ButtonHTMLAttributes<HTMLButtonElement>)}
        type={(passthrough as ButtonHTMLAttributes<HTMLButtonElement>).type ?? "button"}
        className={["lq-link", className].filter(Boolean).join(" ")}
        data-tint={tint}
        data-disabled={disabled || undefined}
        disabled={disabled}
        aria-label={ariaLabel}
        ref={forwardedRef as Ref<HTMLButtonElement>}
        onClick={makeHandleClick<HTMLButtonElement>(disabled, onClick as LinkActionProps["onClick"])}
      >
        {children}
      </button>
    )
  }
  if (variant === "inline") {
    // The href-less inline action returned above. This branch therefore has
    // an anchor root, so the union click handler uses its anchor-typed arm.
    const navOnClick = onClick as ((event: MouseEvent<HTMLAnchorElement>) => void) | undefined
    const handleClick = makeHandleClick<HTMLAnchorElement>(disabled, navOnClick)
    return (
      <a
        {...(passthrough as AnchorHTMLAttributes<HTMLAnchorElement>)}
        href={href}
        target={target}
        rel={rel}
        className={["lq-link", className].filter(Boolean).join(" ")}
        data-tint={tint}
        data-disabled={disabled || undefined}
        aria-label={navigationLabel}
        aria-disabled={disabled || undefined}
        ref={forwardedRef as Ref<HTMLAnchorElement>}
        onClick={handleClick}
      >
        {children}
        {newTabSuffix}
      </a>
    )
  }

  // Glass surface — the composed Button. `variant` is a ButtonVariant here (the
  // "inline" arm returned above).
  //
  // Action mode (no href) — a share/command with no destination is an ACTION,
  // so the root is a native `<button>` (correct semantics + native keyboard +
  // native `disabled`, Shape N). A Link-owned native button is merged with Button via asChild so native
  // roles remain distinct from Button's purpose role.
  if (href === undefined) {
    const actionOnClick = onClick as ((event: MouseEvent<HTMLButtonElement>) => void) | undefined
    const handleClick = makeHandleClick<HTMLButtonElement>(disabled, actionOnClick)
    return (
      <GlassActionLink
        nativeProps={passthrough as ButtonHTMLAttributes<HTMLButtonElement>}
        variant={variant}
        size={size}
        tint={tint}
        disabled={disabled}
        className={className}
        ref={forwardedRef as Ref<HTMLButtonElement>}
        onClick={handleClick}
        leadingIcon={leadingIcon}
        trailingIcon={trailingIcon}
        aria-label={ariaLabel}
      >
        {children}
      </GlassActionLink>
    )
  }

  // Navigation mode (href present) — a glass-styled link still NAVIGATES, so the
  // root stays an `<a href>`; Button's material is merged onto it via asChild.
  // `disabled` is forwarded to Button so its own Shape A handling (P0.B4) stamps
  // `data-disabled` + hard-suppresses hover/press motion on the merged anchor —
  // Link's own `aria-disabled` below is the explicit, redundant-safe source of
  // truth for assistive tech. That Slot seam does not render Button's content
  // row, so Link assembles its own `PressableContent` (matching Button's
  // `lq-button-content` geometry) to carry the icon slots. When the anchor has
  // no visible text and at least one icon slot, Link stamps `data-icon-only`
  // (mirroring Button's own icon-only stamping) so Button's square icon-only
  // geometry selectors apply.
  const navOnClick = onClick as ((event: MouseEvent<HTMLAnchorElement>) => void) | undefined
  const handleClick = makeHandleClick<HTMLAnchorElement>(disabled, navOnClick)
  const iconOnly = !hasPressableLabel(children) && (leadingIcon !== undefined || trailingIcon !== undefined)

  return (
    <Button
      asChild
      aria-label={navigationLabel}
      variant={variant}
      size={size}
      tint={tint}
      disabled={disabled}
      className={className}
      ref={forwardedRef as Ref<HTMLElement>}
      // Button's asChild arm accepts a handler on the merged HTMLElement;
      // Link owns this concrete anchor and keeps its narrower callback type.
      onClick={handleClick as (event: MouseEvent<HTMLElement>) => void}
    >
      <a
        {...(passthrough as AnchorHTMLAttributes<HTMLAnchorElement>)}
        href={href}
        target={target}
        rel={rel}
        aria-label={navigationLabel}
        aria-disabled={disabled || undefined}
        data-icon-only={iconOnly || undefined}
      >
        <PressableContent className="lq-button-content" leadingIcon={leadingIcon} trailingIcon={trailingIcon}>
          {children}
        </PressableContent>
        {newTabSuffix}
      </a>
    </Button>
  )
}
