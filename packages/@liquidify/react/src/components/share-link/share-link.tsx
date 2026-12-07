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
 * and caller children supply visible text. Without custom content or icon slots,
 * the decorative tray-and-up-arrow {@link Icon} (`name="share"`) renders alone.
 * The consumer supplies the complete accessible name.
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
 * Activation calls onClick once with the native button click event. Calling
 * preventDefault() cancels sharing. onShare reports completion or fallback.
 *
 * @example
 * ```tsx
 * <ShareLink item="https://liquidify.dev" subject="Liquidify" aria-label="Share Liquidify" />
 * ```
 *
 * @example
 * ```tsx
 * <ShareLink
 *   item={photoUrl}
 *   aria-label="Send photo"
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
import type { LiquidTintValue, SizedControlProps, TintableControlProps } from "../../liquid-component-props"
import { requireText } from "../../shared/consumer-text"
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
interface ShareLinkCommonProps extends SizedControlProps<HTMLButtonElement>, TintableControlProps<HTMLButtonElement> {
  /**
   * Sets the content to share. Absolute URLs are shared as links and other strings as text.
   */
  readonly item: string

  /**
   * Adds a title to the share payload, such as the subject of an email.
   */
  readonly subject?: string

  /**
   * Optional accompanying message — SwiftUI `ShareLink(message:)`. Maps to the
   * Web Share payload's `text`, shown alongside a shared `url`.
   */
  readonly message?: string

  /**
   * Provides the visible share label. Supply aria-label even when the button displays text.
   * @remarks children role: label.
   */
  readonly children?: ReactNode

  /**
   * Displays a glyph before the content. Supplying either icon replaces the default share glyph.
   */
  readonly leadingIcon?: ReactNode

  /**
   * Displays a glyph after the content.
   */
  readonly trailingIcon?: ReactNode

  /** Runs once before sharing. Calling preventDefault() cancels the share invocation. */
  readonly onClick?: (event: MouseEvent<HTMLButtonElement>) => void

  /**
   * Called with {@link ShareLinkProps.item | item} after `navigator.share`
   * fulfills, or synchronously as the fallback when Web Share is unavailable.
   * The item-only payload does not distinguish these paths or prove delivery
   * to a recipient. A fallback can copy content or open a custom menu; do not
   * treat every invocation as confirmed native-share completion. Not called
   * for native cancellation (`AbortError`). Activation uses `onClick`.
   *
   * An exception thrown by this callback in the native promise path currently
   * reaches `onError`; an exception in the synchronous fallback propagates.
   * Separate outcome/error callbacks require a future additive API design.
   */
  readonly onShare?: (item: string) => void

  /**
   * Receives native share failures other than user cancellation. Without a handler, the failure is reported through the global error handler.
   */
  readonly onError?: (error: unknown) => void

  /**
   * Selects the visual style of the share trigger.
   * @defaultValue "automatic"
   */
  readonly variant?: ButtonVariant

  /**
   * Sets the size of the share button. An explicit size overrides the group size.
   * @defaultValue - In a ControlGroup → group size
   * - Standalone → "regular"
   */
  readonly size?: ButtonSize

  /**
   * Prevents activation. A disabled ControlGroup also disables the button, even when this prop is false.
   * @defaultValue - In a disabled ControlGroup → true
   * - Otherwise → false
   */
  readonly disabled?: boolean

  /**
   * Sets the button accent. An explicit tint overrides the group tint.
   * @defaultValue - In a tinted ControlGroup → group tint
   * - Otherwise → no tint override
   */
  readonly tint?: LiquidTintValue
}

/**
 * Every ShareLink requires its consumer-owned accessible name.
 */
export interface ShareLinkProps extends ShareLinkCommonProps {
  /** Supplies the required nonblank accessible name, including when the button has visible text. */
  readonly "aria-label": string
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
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) handleShare()
      }}
      aria-label={requireText(ariaLabel, "ShareLink.aria-label")}
      leadingIcon={useDefaultLabel ? <Icon name="share" /> : leadingIcon}
      trailingIcon={trailingIcon}
      // No href — a share has no destination, so Link renders its action shape
      // (a native <button>). ShareLink never uses Link's inline surface.
    >
      {children}
    </Link>
  )
}
