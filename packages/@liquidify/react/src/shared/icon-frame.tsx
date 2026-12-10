import type { ComponentPropsWithRef, ReactNode } from "react"
import type { LiquidTintValue } from "../liquid-component-props"
import type { Size } from "../sizing"

interface IconFrameProps
  extends Pick<
    ComponentPropsWithRef<"svg">,
    "className" | "ref" | "role" | "aria-label" | "aria-labelledby" | "aria-hidden"
  > {
  readonly name?: string
  readonly glyph: ReactNode
  readonly size?: Size
  readonly tint?: LiquidTintValue
}

/** Shared SVG frame for the registry and controls with a fixed glyph. */
export function IconFrame({ name, glyph, size, tint, className, ...attributes }: IconFrameProps) {
  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: The caller supplies a name for informative artwork or hides decorative artwork.
    <svg
      {...attributes}
      data-size={size}
      data-icon={name}
      data-tint={tint}
      viewBox="0 0 24 24"
      className={className ? `lq-icon ${className}` : "lq-icon"}
    >
      {glyph}
    </svg>
  )
}
