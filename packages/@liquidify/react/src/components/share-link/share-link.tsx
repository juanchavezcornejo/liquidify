"use client"

/**
 * ShareLink — the system-share action surface of `\@liquidify/react`.
 *
 * A **presentational** specialisation of {@link Link}: it composes a glass
 * {@link Link} (variant / size / tint / disabled all delegated, so it inherits
 * the four-layer glass engine and `--lq-*` tokens unchanged — ADR-0003/0009)
 * and adds one behaviour — invoking the platform share sheet via the Web Share
 * API (`navigator.share`). Because a share has no destination, the composed Link
 * is rendered in its action shape (no `href`), so it is a native `<button>`.
 * ShareLink never uses Link's inline (Text) surface.
 *
 * Glass obligation (ADR-0012 / D3): ShareLink owns no surface of its own — the
 * obligatory Liquid Glass material is rendered by the composed {@link Link}
 * (which composes {@link Link}); ShareLink never calls `useGlass` directly.
 *
 * Mirrors SwiftUI `ShareLink`: {@link ShareLinkProps.item | item} is the thing
 * to share, {@link ShareLinkProps.subject | subject} / {@link
 * ShareLinkProps.message | message} map to the share payload's `title` / `text`,
 * and the default label is the "Share" text flanked by the tray-and-up-arrow
 * {@link Icon} (`name="share"`) — the same glyph Apple's `square.and.arrow.up`
 * connotes, self-drawn (never an SF Symbol path). A custom label is any
 * `children`.
 *
 * @remarks
 * Presentational only — it owns no share UI of its own; the OS renders the
 * sheet. When the Web Share API is unavailable (non-secure context, or a
 * browser without it) the click is a no-op share and defers to the consumer via
 * {@link ShareLinkProps.onShare | onShare}, which also fires after a successful
 * native share. A user-cancelled share (`AbortError`) is swallowed silently, as
 * on iOS; any other rejection surfaces via {@link ShareLinkProps.onError |
 * onError} or, absent a handler, is handed to {@link globalThis.reportError} as
 * a documented fallback — a real failure is never silently lost.
 *
 * Activation (`docs/api-conventions.md` §1): {@link ShareLinkProps.onPress |
 * onPress} is the payload-free semantic activation, firing once per
 * interaction; {@link ShareLinkProps.onClick | onClick} is the documented
 * low-level escape hatch and fires FIRST — `event.preventDefault()` there
 * suppresses `onPress` AND the share invocation. `onShare` stays a
 * *completion* callback, unaffected by that ordering.
 *
 * @example
 * ```tsx
 * <ShareLink item="https://liquidify.dev" subject="Liquidify" />
 * ```
 *
 * @example
 * ```tsx
 * <ShareLink
 *   item={photoUrl}
 *   message="Look at this"
 *   variant="glassProminent"
 *   onShare={(url) => navigator.clipboard.writeText(url)}
 * >
 *   Send photo
 * </ShareLink>
 * ```
 */
import type { MouseEvent, ReactElement, ReactNode } from "react"
import { useEffect, useRef } from "react"
import { Icon } from "../../icon"
import type { SizedControlProps, TintableControlProps } from "../../liquid-component-props"
import type { ButtonSize, ButtonVariant } from "../button/button"
import { Link } from "../link/link"

export type { ButtonSize, ButtonVariant, LiquidColor } from "../button/button"

/**
 * Props for the {@link ShareLink} component.
 *
 * The surface axes (`variant` / `size` / `tint` / `disabled`) are the subset of
 * {@link ButtonProps} ShareLink forwards verbatim — a ShareLink IS a Button
 * with a fixed action. It adds the share payload (`item` / `subject` /
 * `message`, the SwiftUI `ShareLink(item:subject:message:)` triad) and the
 * post-share hook (`onShare`).
 *
 * `ref` targets the composed Link's native `<button>` — the charter-declared
 * target for ShareLink (`docs/api-conventions.md` §4): ShareLink never
 * supplies `href`, so it always renders Link's action shape.
 */
export interface ShareLinkProps extends SizedControlProps<HTMLButtonElement>, TintableControlProps<HTMLButtonElement> {
  /**
   * The content to share — SwiftUI `ShareLink(item:)`. A value that parses as an
   * absolute URL is shared as the payload's `url`; anything else as its `text`.
   * Required: a ShareLink with nothing to share has no meaning.
   */
  readonly item: string

  /**
   * Optional share title — SwiftUI `ShareLink(subject:)`. Maps to the Web Share
   * payload's `title` (e.g. the pre-filled subject line of an email share).
   */
  readonly subject?: string

  /**
   * Optional accompanying message — SwiftUI `ShareLink(message:)`. Maps to the
   * Web Share payload's `text`, shown alongside a shared `url`.
   */
  readonly message?: string

  /**
   * Custom label. Omit for the default — the "Share" text preceded by the
   * `share` {@link Icon} glyph, matching SwiftUI's default `ShareLink` label.
   * Omit alongside a {@link leadingIcon} / {@link trailingIcon} for an
   * icon-only trigger (supply an `aria-label` in that case).
   *
   * children role: `label` (token parity — ShareLink's text renders through
   * Button, via Link; no `labelProps` seam, per ADR-0028 rule 3 / charter §2
   * rule 5).
   */
  readonly children?: ReactNode

  /**
   * Leading glyph, forwarded to {@link Link}. Supplying either icon slot
   * suppresses the default `share` glyph so the consumer's icon stands alone.
   */
  readonly leadingIcon?: ReactNode

  /** Trailing glyph, forwarded to {@link Link}. */
  readonly trailingIcon?: ReactNode

  /**
   * Semantic activation — SwiftUI's share action closure, payload-free and
   * fired at most once per interaction (charter §1 rule 1). Fires AFTER the
   * {@link onClick} escape hatch when it did not cancel, and immediately
   * before the Web Share invocation. Disabled emits nothing.
   */
  readonly onPress?: () => void

  /**
   * Low-level native passthrough; prefer `onPress`. Fires FIRST — call
   * `event.preventDefault()` here to suppress `onPress` **and** the share
   * invocation (charter §1 rules 2–3).
   */
  readonly onClick?: (event: MouseEvent<HTMLButtonElement>) => void

  /**
   * Called with {@link item} after a successful native share, AND as the
   * fallback when the Web Share API is unavailable — the consumer's hook to copy
   * to the clipboard, open a custom menu, or record analytics. Not called when
   * the user cancels the native sheet. A *completion* callback, not activation
   * — unchanged by the `onPress` addition (charter §1).
   */
  readonly onShare?: (item: string) => void

  /**
   * Called when the native share sheet rejects for a reason other than the
   * user cancelling it (`AbortError`, which is always swallowed silently, as on
   * iOS). Web Share can reject for e.g. a malformed payload or a permissions
   * failure; without a handler the failure is handed to
   * {@link globalThis.reportError} as a documented fallback — surfacing to the
   * global error-reporting path (`window.onerror` / devtools) rather than being
   * silently lost.
   */
  readonly onError?: (error: unknown) => void

  /** Glass style, delegated to {@link Link}. Defaults to `"automatic"`. */
  readonly variant?: ButtonVariant

  /**
   * Control size, delegated to {@link Link} — narrows the inherited
   * {@link SizedControlProps} `size` axis to the three sizes the glass surface ships.
   */
  readonly size?: ButtonSize

  /** Disables the control, delegated to {@link Link}. */
  readonly disabled?: boolean

  /** Accessible name override — required when {@link children} is icon-only. */
  readonly "aria-label"?: string

  // `tint` (system accent), `className` (surface class), and `ref` are inherited
  // from TintableControlProps / SizedControlProps and forwarded to Link.
}

/**
 * A minimal structural view of the Web Share API — just the surface ShareLink
 * touches. Avoids depending on the ambient DOM lib's `Navigator.share` typing
 * (absent in some `lib` targets) while staying `navigator`-shaped.
 */
interface ShareCapableNavigator {
  share?: (data: { url?: string; text?: string; title?: string }) => Promise<void>
}

/** True when `value` parses as an absolute URL — decides `url` vs `text`. */
const isAbsoluteUrl = (value: string): boolean => {
  try {
    // eslint-disable-next-line no-new
    new URL(value)
    return true
  } catch {
    return false
  }
}

/**
 * ShareLink — the system-share action surface of `\@liquidify/react`.
 *
 * @param props - See {@link ShareLinkProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR, biome).
 * - Adds no glass/CSS of its own — the surface is {@link Link}, the glyph is
 *   {@link Icon}. Behaviour-only.
 */
export const ShareLink = ({
  item,
  subject,
  message,
  children,
  leadingIcon,
  trailingIcon,
  onPress,
  onClick,
  onShare,
  onError,
  variant = "automatic",
  size,
  tint,
  disabled = false,
  className,
  ref: forwardedRef,
  "aria-label": ariaLabel,
}: ShareLinkProps): ReactElement => {
  // Guards the async `navigator.share` completion (`onShare` / `onError`)
  // against firing into a torn-down tree — the promise can settle after the
  // consumer has already unmounted ShareLink (charter §8/§9).
  const mountedRef = useRef(true)
  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const handleShare = (): void => {
    // `item` always reaches the payload: as `url` when it parses as an
    // absolute URL, else as `text`. `message` maps to the Web Share `text`
    // field too, but for a non-URL item that field is already carrying
    // `item` — so `message` is appended rather than overwriting it, or the
    // required `item` content would silently vanish from the share sheet.
    const payload: { url?: string; text?: string; title?: string } = isAbsoluteUrl(item)
      ? { url: item, ...(message !== undefined ? { text: message } : {}) }
      : { text: message !== undefined ? `${message}\n\n${item}` : item }
    if (subject !== undefined) payload.title = subject

    const nav = typeof navigator === "undefined" ? undefined : (navigator as Navigator & ShareCapableNavigator)

    if (nav?.share) {
      nav
        .share(payload)
        .then(() => {
          if (mountedRef.current) onShare?.(item)
        })
        .catch((error: unknown) => {
          // User-cancelled the native sheet (AbortError) — swallow silently,
          // as on iOS. Any other rejection surfaces via onError when supplied.
          // Documented fallback when no handler is given: hand the failure to
          // globalThis.reportError, so it reaches the global error-reporting
          // path (window.onerror / devtools / error tooling) — a real failure
          // is never silently lost. Deliberately NOT re-thrown: a rethrow here
          // is a fire-and-forget unhandled promise rejection, which is
          // untrackable and non-deterministic under a test runner; reportError
          // surfaces just as loudly without poisoning the process.
          if (error instanceof DOMException && error.name === "AbortError") return
          if (onError) {
            if (mountedRef.current) onError(error)
            return
          }
          globalThis.reportError(error)
        })
      return
    }

    // No Web Share API — defer to the consumer's fallback (clipboard, menu, …).
    onShare?.(item)
  }

  // Default label surface — the SwiftUI `ShareLink(item:)` look: the `share`
  // glyph + "Share". Applies only when the consumer supplies neither their own
  // label (children) nor an icon slot; any of those opts into a custom surface.
  const useDefaultLabel = children === undefined && leadingIcon === undefined && trailingIcon === undefined

  return (
    <Link
      variant={variant}
      size={size}
      tint={tint}
      disabled={disabled}
      className={className}
      // Truthful, uncast — Link's action mode (no `href` below) targets
      // `Ref<HTMLButtonElement>`, matching ShareLink's own narrowed ref
      // (charter §4). ShareLink never supplies `href`, so this is always the
      // action-mode arm.
      ref={forwardedRef}
      // The native escape hatch (charter §1 rule 2) forwards verbatim; Link's
      // own ordering/cancellation contract (onClick fires first,
      // preventDefault() there suppresses onPress) carries the guarantee.
      onClick={onClick}
      // Semantic activation (charter §1 rule 1): the consumer's onPress runs
      // first, then the share invocation — both suppressed together by a
      // cancelled onClick, since Link only invokes its own onPress when the
      // escape hatch above did not call preventDefault().
      onPress={() => {
        onPress?.()
        handleShare()
      }}
      aria-label={ariaLabel}
      leadingIcon={useDefaultLabel ? <Icon name="share" /> : leadingIcon}
      trailingIcon={trailingIcon}
      // No href — a share has no destination, so Link renders its action shape
      // (a native <button>). ShareLink never uses Link's inline surface.
    >
      {children ?? (useDefaultLabel ? "Share" : undefined)}
    </Link>
  )
}
