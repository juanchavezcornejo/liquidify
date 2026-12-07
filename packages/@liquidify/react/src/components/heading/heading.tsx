"use client"
import type { ComponentPropsWithRef, ReactNode } from "react"
import type { ComposedProps } from "../../liquid-component-props"
import { nativeAttributes } from "../../shared/native-attributes"
import { Text, type TextResponsiveStyle } from "../text/text"
export interface HeadingProps
  extends ComposedProps<HTMLHeadingElement>,
    Omit<ComponentPropsWithRef<"h1">, "style" | "className" | "ref" | "children" | "dangerouslySetInnerHTML"> {
  /** Native heading content. children role: content. @defaultValue `undefined` */
  readonly children?: ReactNode
  /** Semantic heading level. @defaultValue `"h2"` */
  readonly as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6"
  /**
   * Visual recipe, independent of heading level.
   * @defaultValue - as="h1" → "title"
   * - as="h2" → "section"
   * - as="h3" → "subsection"
   * - as="h4" → "subsection"
   * - as="h5" → "subsection"
   * - as="h6" → "subsection"
   */
  readonly variant?: TextResponsiveStyle
}
/** Semantic level and responsive visual hierarchy are independent. */
export function Heading({ as = "h2", variant, className = "", ...props }: HeadingProps) {
  const recipe = variant ?? (as === "h1" ? "title" : as === "h2" ? "section" : "subsection")
  return (
    <Text
      {...nativeAttributes(props)}
      as={as}
      variant="headline"
      weight={recipe === "hero" || recipe === "display" ? "bold" : "semibold"}
      lineHeight={recipe === "display" ? "tight" : "standard"}
      tracking={recipe === "display" ? "tight" : "standard"}
      wrap={recipe === "hero" || recipe === "display" ? "balance" : "breakWord"}
      color="inherit"
      className={`lq-heading ${className}`}
      responsiveStyle={recipe}
    />
  )
}
