"use client"

/**
 * PressableSurface + PressableContent — the shared pressable primitive of the
 * `@liquidify/react` package.
 *
 * PressableContent is the leading→label→trailing flex row. PressableSurface
 * wraps it in a polymorphic, glass-agnostic root (native element via `as`, or a
 * merged child via `asChild`/Slot) and stamps icon-only geometry. Glass is
 * host-owned: a host that wants a glass capsule calls `useGlass` itself and
 * passes the class + attrs in via `className` + the spread props.
 *
 * Lives at `src/shared/`, NOT under `components/<name>/`, so the five-file
 * `component_files` convention does not apply — a shared internal primitive,
 * like Thumb / Track. Styling is tokens-only (ADR-0003).
 */
import type { ElementType, ReactElement, ReactNode, Ref } from "react"
import { Slot } from "./slot"

/** Props for {@link PressableContent}. */
export interface PressableContentProps {
  /** Host content-row class appended to the base `lq-pressable-content`. */
  readonly className?: string
  /** Optional leading glyph, rendered before the label. */
  readonly leadingIcon?: ReactNode
  /** Optional trailing glyph, rendered after the label. */
  readonly trailingIcon?: ReactNode
  /** The label content, rendered unwrapped between the icon slots. */
  readonly children?: ReactNode
}

/**
 * PressableContent — the shared icon/label/icon flex row.
 *
 * Renders the label unwrapped between the optional icon slots, so a no-icon
 * host's DOM is identical to a bare `{children}`.
 */
export const PressableContent = ({
  className,
  leadingIcon,
  trailingIcon,
  children,
}: PressableContentProps): ReactElement => (
  <span className={["lq-pressable-content", className].filter(Boolean).join(" ")}>
    {leadingIcon}
    {children}
    {trailingIcon}
  </span>
)

/** Props for {@link PressableSurface}. The index signature carries the spread
 * pass-through props (glass attrs, `data-*`, `aria-*`, `type`, `disabled`,
 * `onClick`, …) a host stamps on the root. */
export interface PressableSurfaceProps {
  /** Root element type. Ignored when {@link asChild} is set. @defaultValue `"button"` */
  readonly as?: ElementType
  /** Merge the surface onto a single element child via {@link Slot} instead of rendering a root. */
  readonly asChild?: boolean
  /** Host class chain merged after the base `lq-pressable-surface` (e.g. the glass class + `lq-button`). */
  readonly className?: string
  /** Host class for the content row, forwarded to {@link PressableContent}. */
  readonly contentClassName?: string
  /** Optional leading glyph. */
  readonly leadingIcon?: ReactNode
  /** Optional trailing glyph. */
  readonly trailingIcon?: ReactNode
  /** Node rendered as the first child, before the content row (e.g. a loading spinner). */
  readonly prefix?: ReactNode
  /** Label content (or, in `asChild` mode, the single element to merge onto). */
  readonly children?: ReactNode
  /** Forwarded ref to the rendered root. */
  readonly ref?: Ref<HTMLElement>
  readonly [key: string]: unknown
}

/** Whether children contain a usable label; shared by pressable composition wrappers. */
export const hasPressableLabel = (children: ReactNode): boolean =>
  children !== undefined && children !== null && children !== false && children !== ""

/**
 * PressableSurface — the shared pressable root.
 *
 * Glass-agnostic: a host that wants a glass capsule calls `useGlass` and passes
 * the class + attrs in. Owns the root element, `asChild`/Slot composition, ref
 * forwarding, the content row, and icon-only stamping.
 */
export const PressableSurface = ({
  as,
  asChild = false,
  className,
  contentClassName,
  leadingIcon,
  trailingIcon,
  prefix,
  children,
  ref,
  ...rest
}: PressableSurfaceProps): ReactElement => {
  const mergedClassName = ["lq-pressable-surface", className].filter(Boolean).join(" ")

  // asChild: merge the surface onto the consumer's element; the child owns its
  // own content, so no content row / icon slots are rendered here.
  if (asChild) {
    return (
      <Slot {...rest} ref={ref} className={mergedClassName}>
        {children}
      </Slot>
    )
  }

  const iconOnly = !hasPressableLabel(children) && (leadingIcon !== undefined || trailingIcon !== undefined)
  const Root = (as ?? "button") as ElementType

  return (
    <Root {...rest} ref={ref} data-icon-only={iconOnly || undefined} className={mergedClassName}>
      {prefix}
      <PressableContent className={contentClassName} leadingIcon={leadingIcon} trailingIcon={trailingIcon}>
        {children}
      </PressableContent>
    </Root>
  )
}
