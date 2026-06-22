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
import type { ReactElement, ReactNode } from "react"
import "../styles.css"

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
