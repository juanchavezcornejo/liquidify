"use client"

import {
  type CSSProperties,
  cloneElement,
  type ForwardedRef,
  Fragment,
  forwardRef,
  isValidElement,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react"
import { useMergedRefs } from "./merge-refs"

/**
 * Chain the slot's (owner) handler with the child's own handler.
 *
 * Handler order (P0.B4): the owner handler runs first, then the child's —
 * UNLESS the owner handler cancels the event via `preventDefault()`, in which
 * case the child handler is not invoked (`defaultPrevented` cancellation).
 */
function chain(
  ownHandler: ((event: unknown) => void) | undefined,
  childHandler: ((event: unknown) => void) | undefined,
): ((event: unknown) => void) | undefined {
  if (ownHandler === undefined) return childHandler
  if (childHandler === undefined) return ownHandler
  return (event) => {
    ownHandler(event)
    if ((event as { defaultPrevented?: boolean } | null | undefined)?.defaultPrevented === true) return
    childHandler(event)
  }
}

/**
 * The host elements on which the `disabled` attribute is valid. Slot must not
 * merge `disabled` onto any other tag — `<div disabled="">` is invalid HTML
 * (P0.B4: ContextMenu leaked exactly that).
 */
const FORM_DISABLED_TAGS = new Set(["button", "fieldset", "input", "optgroup", "option", "select", "textarea"])

/** Props for {@link Slot}: arbitrary element props plus a single element child. */
export interface SlotProps {
  readonly children?: ReactNode
  readonly [key: string]: unknown
}

/**
 * Radix-style `Slot` — merges the props passed to it onto its single React
 * element child instead of rendering a wrapper (D4, §06). Rolled in-house
 * (no Radix dependency, D4). Merge rules:
 *
 * - `className` — concatenated (slot first, child second) so both survive.
 * - `style` — shallow-merged, child wins on a key collision.
 * - `on*` event handlers — chained: the slot's (owner) handler runs first,
 *   then the child's, unless the owner handler calls `preventDefault()` —
 *   a `defaultPrevented` event cancels the child handler (P0.B4).
 * - `disabled` — merged only onto form controls (`button`, `input`, `select`,
 *   …); on any other host tag the slot's `disabled` is dropped rather than
 *   leaking an invalid attribute (the child's own explicit `disabled` is
 *   left untouched).
 * - every other prop (ARIA, `data-*`, …) — slot value is the default, an
 *   explicit child prop wins.
 * - `ref` — composed via the memoized {@link useMergedRefs}, so the slot's
 *   ref and the child's ref both receive the node without detach/reattach
 *   churn on re-render.
 *
 * The child must be exactly one valid React element; anything else (text,
 * multiple children, a Fragment, or an array — even a single-element array) throws in
 * EVERY build, production included (P0.B4).
 */
export const Slot = /* @__PURE__ */ forwardRef<HTMLElement, SlotProps>(function Slot(
  { children, ...slotProps },
  forwardedRef: ForwardedRef<HTMLElement>,
): ReactElement {
  if (!isValidElement(children) || children.type === Fragment) {
    throw new Error("Slot expects a single React element child when `asChild` is set; Fragments are not supported.")
  }

  const child = children as ReactElement<Record<string, unknown> & { ref?: Ref<HTMLElement> }>
  const childProps = child.props
  const mergedRef = useMergedRefs(forwardedRef, childProps.ref)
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

  // `disabled` is a form-control attribute: never leak the slot's `disabled`
  // onto a non-form host tag (the child's own explicit value is respected).
  if (
    "disabled" in merged &&
    !("disabled" in childProps) &&
    typeof child.type === "string" &&
    !FORM_DISABLED_TAGS.has(child.type)
  ) {
    delete merged.disabled
  }

  merged.ref = mergedRef
  return cloneElement(child, merged)
})
