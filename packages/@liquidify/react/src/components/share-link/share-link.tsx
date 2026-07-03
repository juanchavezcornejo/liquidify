"use client"

/**
 * ShareLink — the system-share action surface of `\@liquidify/react`.
 *
 * A **presentational** wrapper over {@link Button}: it renders the same Liquid
 * Glass action surface (variant / size / tint / disabled all delegated to
 * Button, so it inherits the four-layer glass engine and `--lq-*` tokens
 * unchanged — ADR-0003/0009) and adds one behaviour — invoking the platform
 * share sheet via the Web Share API (`navigator.share`).
 *
 * Glass obligation (ADR-0012 / D3): ShareLink owns no surface of its own — the
 * obligatory Liquid Glass material is rendered by the composed {@link Button}
 * through its `useGlass()` engine; ShareLink never calls `useGlass` directly.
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
 * on iOS.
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
import type { ReactElement, ReactNode } from "react"
import { Icon } from "../../icon"
import type { SizedControlProps, TintableControlProps } from "../../liquid-component-props"
import { Button, type ButtonSize, type ButtonVariant } from "../button/button"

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
   * Leading glyph, forwarded to {@link Button}. Supplying either icon slot
   * suppresses the default `share` glyph so the consumer's icon stands alone.
   */
  readonly leadingIcon?: ReactNode

  /** Trailing glyph, forwarded to {@link Button}. */
  readonly trailingIcon?: ReactNode

  /**
   * Called with {@link item} after a successful native share, AND as the
   * fallback when the Web Share API is unavailable — the consumer's hook to copy
   * to the clipboard, open a custom menu, or record analytics. Not called when
   * the user cancels the native sheet.
   */
  readonly onShare?: (item: string) => void

  /** Glass style, delegated to {@link Button}. Defaults to `"automatic"`. */
  readonly variant?: ButtonVariant

  /**
   * Control size, delegated to {@link Button} — narrows the inherited
   * {@link SizedControlProps} `size` axis to the three sizes Button ships.
   */
  readonly size?: ButtonSize

  /** Disables the control, delegated to {@link Button}. */
  readonly disabled?: boolean

  /** Accessible name override — required when {@link children} is icon-only. */
  readonly "aria-label"?: string

  // `tint` (system accent), `className` (surface class), and `ref` are inherited
  // from TintableControlProps / SizedControlProps and forwarded to Button.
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
 * - Adds no glass/CSS of its own — the surface is {@link Button}, the glyph is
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
  variant = "automatic",
  size,
  tint,
  disabled = false,
  className,
  ref: forwardedRef,
  "aria-label": ariaLabel,
}: ShareLinkProps): ReactElement => {
  const handleShare = (): void => {
    const payload: { url?: string; text?: string; title?: string } = isAbsoluteUrl(item)
      ? { url: item }
      : { text: item }
    if (subject !== undefined) payload.title = subject
    if (message !== undefined) payload.text = message

    const nav = typeof navigator === "undefined" ? undefined : (navigator as Navigator & ShareCapableNavigator)

    if (nav?.share) {
      nav
        .share(payload)
        .then(() => onShare?.(item))
        // User-cancelled the native sheet (AbortError) — swallow silently, as on
        // iOS. Any other rejection is also non-fatal for a presentational share.
        .catch(() => {})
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
    <Button
      variant={variant}
      size={size}
      tint={tint}
      disabled={disabled}
      className={className}
      ref={forwardedRef}
      onClick={handleShare}
      aria-label={ariaLabel}
      leadingIcon={useDefaultLabel ? <Icon name="share" /> : leadingIcon}
      trailingIcon={trailingIcon}
    >
      {children ?? (useDefaultLabel ? "Share" : undefined)}
    </Button>
  )
}
