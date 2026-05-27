/**
 * Button — primary action surface of the `@liquidify/react` package.
 *
 * Renders Apple's Liquid Glass material via the four-layer glass engine.
 * See `spec.md` (LQ-412) for the full anatomy / variants / states.
 *
 * @remarks
 * Stub from /scaffold step 04 (LQ-415). Real implementation lands in
 * LQ-417; do not consume from application code until then.
 */
import type { ReactNode } from "react"

export interface ButtonProps {
  children: ReactNode
}

export const Button = (_props: ButtonProps): JSX.Element => {
  throw new Error("Button: not yet implemented (LQ-417)")
}
