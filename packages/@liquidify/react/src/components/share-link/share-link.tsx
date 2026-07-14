"use client"

/**
 * ShareLink — the system-share action surface of `\@liquidify/react`.
 *
 * A **presentational** specialisation of {@link Link}: it composes a glass
 * {@link Link} (variant / size / tint / disabled all delegated, so it inherits
 * the four-layer glass engine and `--lq-*` tokens unchanged — ADR-0003/0009)
 * and adds one behaviour — invoking the platform share sheet via the Web Share
 * API (`navigator.share`). Because a share has no destination, the composed Link
 * is rendered in its action shape (no `href`), so it is an `<a role="button">`.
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
 * onError} or, absent a handler, is rethrown as an unhandled promise
 * rejection as a documented fallback — a real failure is never silently lost.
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
import type { ReactElement, ReactNode, Ref } from "react"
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
 */
export interface ShareLinkProps extends SizedControlProps, TintableControlProps {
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
   * Called with {@link item} after a successful native share, AND as the
   * fallback when the Web Share API is unavailable — the consumer's hook to copy
   * to the clipboard, open a custom menu, or record analytics. Not called when
   * the user cancels the native sheet.
   */
  readonly onShare?: (item: string) => void

  /**
   * Called when the native share sheet rejects for a reason other than the
   * user cancelling it (`AbortError`, which is always swallowed silently, as on
   * iOS). Web Share can reject for e.g. a malformed payload or a permissions
   * failure; without a handler the failure is rethrown as a documented
   * fallback, surfacing as an unhandled promise rejection rather than being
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
        .then(() => onShare?.(item))
        .catch((error: unknown) => {
          // User-cancelled the native sheet (AbortError) — swallow silently,
          // as on iOS. Any other rejection surfaces via onError when supplied.
          // Documented fallback when no handler is given: rethrow, so it
          // surfaces as an unhandled promise rejection (visible in devtools /
          // error-reporting tooling) — a real failure is never silently lost.
          if (error instanceof DOMException && error.name === "AbortError") return
          if (onError) {
            onError(error)
            return
          }
          throw error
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
      // Widening→narrowing cast: ShareLink's OWN `ref` has not migrated to the
      // charter's per-component narrowing yet (out of scope for this pass —
      // ShareLink gets its own Phase 3 pass; `docs/api-conventions.md` §4
      // Applicability already declares its target as `Ref<HTMLButtonElement>`).
      // ShareLink never supplies `href` to the composed Link, so it always
      // renders the action-mode `<button>` this cast documents — truthful at
      // runtime today, and the cast itself disappears once ShareLink's own
      // pass narrows `ShareLinkProps.ref` to `Ref<HTMLButtonElement>`.
      ref={forwardedRef as Ref<HTMLButtonElement>}
      onClick={handleShare}
      aria-label={ariaLabel}
      leadingIcon={useDefaultLabel ? <Icon name="share" /> : leadingIcon}
      trailingIcon={trailingIcon}
      // No href — a share has no destination, so Link renders its action shape
      // (<a role="button">). ShareLink never uses Link's inline surface.
    >
      {children ?? (useDefaultLabel ? "Share" : undefined)}
    </Link>
  )
}
