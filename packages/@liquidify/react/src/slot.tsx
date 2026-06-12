"use client"

import {
  Children,
  type CSSProperties,
  cloneElement,
  type ForwardedRef,
  forwardRef,
  isValidElement,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react"

/**
 * Compose two refs into one callback ref so both the library and the consumer
 * receive the node (D4 `asChild`). Object refs and callback refs are both
 * supported; `null`/`undefined` are skipped.
 */
function setRef<T>(ref: Ref<T> | undefined, value: T | null): void {
  if (typeof ref === "function") {
    ref(value)
  } else if (ref !== null && ref !== undefined) {
    ;(ref as { current: T | null }).current = value
  }
}

function composeRefs<T>(...refs: (Ref<T> | undefined)[]): (node: T | null) => void {
  return (node) => {
    for (const ref of refs) setRef(ref, node)
  }
}

/** Chain two event handlers; the slot's runs first, then the child's. */
function chain(
  ownHandler: ((event: unknown) => void) | undefined,
  childHandler: ((event: unknown) => void) | undefined,
): ((event: unknown) => void) | undefined {
  if (ownHandler === undefined) return childHandler
  if (childHandler === undefined) return ownHandler
  return (event) => {
    ownHandler(event)
    childHandler(event)
  }
}

/** Props for {@link Slot}: arbitrary element props plus a single element child. */
export interface SlotProps {
  readonly children?: ReactNode
  readonly [key: string]: unknown
}

/**
 * Radix-style `Slot` — merges the props passed to it onto its single React
 * element child instead of rendering a wrapper (D4, §24.11). Rolled in-house
 * (no Radix dependency, D4). Merge rules:
 *
 * - `className` — concatenated (slot first, child second) so both survive.
 * - `style` — shallow-merged, child wins on a key collision.
 * - `on*` event handlers — chained (slot then child).
 * - every other prop — slot value is the default, an explicit child prop wins.
 * - `ref` — composed, so the slot's ref and the child's ref both receive the
 *   node.
 *
 * The child must be a single valid React element; anything else throws in dev
 * and renders nothing in production, mirroring Radix's contract.
 */
export const Slot = forwardRef<HTMLElement, SlotProps>(function Slot(
  { children, ...slotProps },
  forwardedRef: ForwardedRef<HTMLElement>,
): ReactElement | null {
  if (!isValidElement(children)) {
    if (process.env.NODE_ENV !== "production" && Children.count(children) > 1) {
      throw new Error("Slot expects a single React element child when `asChild` is set.")
    }
    return null
  }

  const child = children as ReactElement<Record<string, unknown> & { ref?: Ref<HTMLElement> }>
  const childProps = child.props
  const merged: Record<string, unknown> = { ...slotProps }

  for (const key of Object.keys(childProps)) {
    const slotValue = slotProps[key]
    const childValue = childProps[key]
    if (/^on[A-Z]/.test(key)) {
      merged[key] = chain(slotValue as never, childValue as never)
    } else if (key === "className") {
      merged[key] = [slotProps.className, childValue].filter(Boolean).join(" ")
    } else if (key === "style") {
      merged[key] = { ...(slotProps.style as CSSProperties), ...(childValue as CSSProperties) }
    } else {
      // An explicit child prop wins over the slot default.
      merged[key] = childValue
    }
  }

  merged.ref = composeRefs(forwardedRef, child.props.ref)
  return cloneElement(child, merged)
})
