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
 * Memoized {@link mergeRefs} — returns an identity-stable merged callback ref
 * across re-renders while every ref input is stable (compared element-wise, so
 * a variadic call site works without a fixed-length dependency array).
 *
 * A fresh callback identity on every render makes React detach (`ref(null)`)
 * and reattach the node each render; this hook is what {@link Slot} uses to
 * compose the forwarded ref with the child's own ref without that churn (P0.B4).
 */
export function useMergedRefs<T>(...refs: (Ref<T> | undefined)[]): RefCallback<T> {
  const cache = useRef<{ refs: (Ref<T> | undefined)[]; merged: RefCallback<T> } | null>(null)
  const prev = cache.current
  if (prev === null || prev.refs.length !== refs.length || refs.some((ref, i) => ref !== prev.refs[i])) {
    cache.current = { refs, merged: mergeRefs(...refs) }
  }
  return (cache.current as { merged: RefCallback<T> }).merged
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
