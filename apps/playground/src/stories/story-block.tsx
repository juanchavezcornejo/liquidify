import { Divider } from "@liquidify/react"
import type { CSSProperties, ReactNode } from "react"

/**
 * Playground-local inspector chrome (LQ-audit P0.B2 / §12 `public_export_allowlist`).
 *
 * `@liquidify/react`'s `story-kit` is dev-only Storybook chrome for the
 * package's own component stories — it is not (and must not be) a public
 * npm subpath, so playground tooling cannot `import` it from the package.
 * This is a minimal, playground-owned copy of the one primitive the
 * catalog/inspector pages (Tokens, Engine, Motion) need — `StoryBlock` —
 * built on the public `Divider` export instead.
 */

/** Props for {@link StoryBlock}. */
export interface StoryBlockProps {
  readonly children: ReactNode
  /** Short heading — identifies the axis or feature being demonstrated. */
  readonly title: string
  /** One-sentence description of what the section shows or how it works. */
  readonly details: string
}

const BLOCK_TITLE_STYLE: CSSProperties = {
  margin: 0,
  fontSize: "var(--lq-font-size-title2)",
  fontWeight: "var(--lq-font-weight-semibold)",
  color: "light-dark(var(--lq-color-label-primary-light), var(--lq-color-label-primary-dark))",
}

const DIVIDER_HAIRLINE =
  "light-dark(var(--lq-color-system-gray-3-default-light), var(--lq-color-system-gray-3-default-dark))"

const BLOCK_DETAILS_STYLE: CSSProperties = {
  margin: 0,
  fontSize: "var(--lq-font-size-body)",
  lineHeight: "var(--lq-line-height-body)",
  color: "light-dark(var(--lq-color-label-secondary-light), var(--lq-color-label-secondary-dark))",
  width: "100%",
}

/** Full-width inspector block for dev-tooling Storybook pages (Engine / Motion / Tokens). */
export const StoryBlock = ({ title, details, children }: StoryBlockProps) => (
  <div
    style={{
      width: "100%",
      boxSizing: "border-box",
      display: "flex",
      flexDirection: "column",
      gap: "var(--lq-space-12)",
      border: `var(--lq-space-1) solid ${DIVIDER_HAIRLINE}`,
      borderRadius: "var(--lq-radius-14)",
      padding: "var(--lq-space-16)",
    }}
  >
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--lq-space-4)" }}>
      <p style={BLOCK_TITLE_STYLE}>{title}</p>
      <p style={BLOCK_DETAILS_STYLE}>{details}</p>
    </div>
    <Divider />
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      {children}
    </div>
  </div>
)
