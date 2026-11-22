"use client"
import type { ComponentPropsWithRef } from "react"
import type { ComposedProps } from "../../liquid-component-props"
import { Text } from "../text/text"
/** Native inline code composed from Text; source is preserved and foreground uses the adaptive primary label color. */
export interface CodeProps
  extends ComposedProps<HTMLElement>,
    Omit<ComponentPropsWithRef<"code">, "style" | "className" | "ref"> {}
export function Code({ className = "", ...props }: CodeProps) {
  return (
    <Text
      {...props}
      as="code"
      variant="inherit"
      fontDesign="monospaced"
      color="primary"
      className={`lq-code ${className}`}
    />
  )
}
