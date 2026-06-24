"use client"

import { type Ref, type RefCallback, useCallback, useRef } from "react"

/**
 * Assign a node to one object-or-callback ref; `null`/`undefined` refs are
 * skipped. The single primitive behind {@link mergeRefs} and
 * {@link useForwardedRef} — replaces the ~10× hand-rolled forwarding closure
 * that was copy-pasted across the catalog (A14).
 */
export function assignRef<T>(ref: Ref<T> | undefined, node: T | null): void {
  if (typeof ref === "function") ref(node)
  else if (ref !== null && ref !== undefined) (ref as { current: T | null }).current = node
}

/**
 * Compose N object-or-callback refs into one callback ref. Every non-nullish ref
 * receives the node (and `null` on detach). Use when a component must hand the
 * same node to several refs (e.g. a forwarded ref + a measurement ref).
 */
export function mergeRefs<T>(...refs: (Ref<T> | undefined)[]): RefCallback<T> {
  return (node) => {
    for (const ref of refs) assignRef(ref, node)
  }
}

/**
 * The control-root pattern: a stable local object ref the component reads
 * internally (geometry, focus, measurement), merged with the consumer's
 * forwarded ref so both observe the mounted node. Returns
 * `[localRef, callbackRef]` — spread the callback onto the rendered element.
 *
 * The callback identity is stable across renders while `forwarded` is stable, so
 * React does not needlessly detach/reattach the ref.
 */
export function useForwardedRef<T>(
  forwarded: Ref<T> | undefined,
): readonly [React.MutableRefObject<T | null>, RefCallback<T>] {
  const local = useRef<T | null>(null)
  const callback = useCallback<RefCallback<T>>(
    (node) => {
      local.current = node
      assignRef(forwarded, node)
    },
    [forwarded],
  )
  return [local, callback]
}
