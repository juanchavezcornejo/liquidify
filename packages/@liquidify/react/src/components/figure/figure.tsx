"use client"
import { type ComponentPropsWithRef, type ReactNode, useId } from "react"
import type { ComposedProps } from "../../liquid-component-props"
import { nativeAttributes } from "../../shared/native-attributes"
import type { LabelProps } from "../../shared/text-label"
import { Text } from "../text/text"
export interface FigureProps
  extends ComposedProps<HTMLElement>,
    Omit<ComponentPropsWithRef<"figure">, "style" | "className" | "ref" | "dangerouslySetInnerHTML"> {
  /**
   * References the figure’s name. A supplied reference takes precedence over the caption ID.
   * @defaultValue - Caption supplied without aria-label → caption ID
   * - Otherwise → unset
   */
  "aria-labelledby"?: ComponentPropsWithRef<"figure">["aria-labelledby"]
  /** Visible caption associated with the figure. @defaultValue `undefined` */
  readonly caption?: ReactNode
  /** Typography overrides for a plain caption, which defaults to primary footnote text with breakWord wrapping. Rich captions retain caller-owned typography. @defaultValue `undefined` */
  readonly captionProps?: LabelProps
}
export function Figure({ caption, captionProps, id, className = "", children, ...props }: FigureProps) {
  const generatedId = useId()
  const captionId = `${id ?? generatedId}-caption`
  return (
    <figure
      {...nativeAttributes(props)}
      id={id}
      className={`lq-figure ${className}`}
      aria-labelledby={
        props["aria-labelledby"] ?? (props["aria-label"] == null && caption != null ? captionId : undefined)
      }
    >
      {children}
      {caption != null &&
        (typeof caption === "string" || typeof caption === "number" ? (
          <Text as="figcaption" id={captionId} variant="footnote" color="primary" wrap="breakWord" {...captionProps}>
            {caption}
          </Text>
        ) : (
          <figcaption id={captionId}>{caption}</figcaption>
        ))}
    </figure>
  )
}
