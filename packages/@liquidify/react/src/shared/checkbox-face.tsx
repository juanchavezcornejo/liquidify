"use client"

/**
 * CheckboxFace — the leading box + trailing label anatomy of a `checkbox`-style
 * control (Toggle's `variant="checkbox"`, the macOS-family `CheckboxToggleStyle`
 * analogue). Extracted to `src/shared/` (like `Thumb` / `Track` / `TextLabel`)
 * so the host `toggle.tsx` stays under the component-source line ceiling; it is
 * an internal primitive, not a package export.
 *
 * Anatomy (spec ## Anatomy): a leading rounded-square **box** holding the
 * structural state glyph — a checkmark when on, a dash when mixed, nothing when
 * off (the position-independent, non-colour on/off cue required by ADR-0019) —
 * then the trailing **label**, routed through the same {@link TextLabel} guard /
 * {@link Text} primitive as the button variant (ADR-0028). The glyph is
 * `aria-hidden`: the accessible state lives on the host's `aria-checked`, never
 * the glyph. Styling is tokens-only (ADR-0003) via `.lq-toggle-checkbox-*`.
 */
import type { ReactElement, ReactNode } from "react"
import { type LabelProps, TextLabel } from "./text-label"

/** The state-glyph paths (24×24 SVG space): a tick, or a mixed dash. */
const GLYPH_PATHS = { check: "M5 12.5 10 17.5 19 7", dash: "M6 12 18 12" } as const

/** The box's structural state glyph — stroked in the box foreground colour. */
const Glyph = ({ kind }: { kind: keyof typeof GLYPH_PATHS }): ReactElement => (
  <svg data-glyph={kind} aria-hidden="true" viewBox="0 0 24 24" className="lq-toggle-checkbox-glyph">
    <path
      className="lq-toggle-checkbox-glyph-path"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      d={GLYPH_PATHS[kind]}
    />
  </svg>
)

/** Props for {@link CheckboxFace}. */
export interface CheckboxFaceProps {
  /** Resting visual state — mixed overlays on/off (the tri-state display). */
  readonly state: "off" | "on" | "mixed"
  /** Per-instance typography override forwarded to the label {@link Text} (ADR-0028). */
  readonly labelProps?: LabelProps
  /** The trailing label content (icon, string, or icon+text). */
  readonly children?: ReactNode
}

/**
 * The box + label face of a checkbox control. Renders the leading box (with the
 * on/mixed glyph) ahead of the trailing label in DOM order — visual leading /
 * trailing == DOM order.
 */
export const CheckboxFace = ({ state, labelProps, children }: CheckboxFaceProps): ReactElement => (
  <>
    <span className="lq-toggle-checkbox-box">
      {state === "on" ? <Glyph kind="check" /> : null}
      {state === "mixed" ? <Glyph kind="dash" /> : null}
    </span>
    <span className="lq-toggle-checkbox-label">
      <TextLabel variant="body" color="inherit" {...labelProps}>
        {children}
      </TextLabel>
    </span>
  </>
)
