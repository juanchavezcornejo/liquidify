"use client"

import { type RefObject, useEffect, useRef, useState } from "react"

/** Reconcile native checked state only after an uncancelled form reset. */
export function useSegmentedControlFormReset(targetRef: RefObject<HTMLElement | null>, onReset: () => void): void {
  // A native reset can change checked without changing a controlled prop.
  const [, reconcile] = useState(0)
  const reset = useRef(onReset)
  const timers = useRef(new Set<number>())
  reset.current = () => {
    onReset()
    reconcile((epoch) => epoch + 1)
  }
  useEffect(
    () => () => {
      for (const timer of timers.current) window.clearTimeout(timer)
      timers.current.clear()
    },
    [],
  )
  // Resolve the actual native owner after each commit, including reparenting
  // and empty→populated collections. Ancestor handlers can still cancel reset.
  useEffect(() => {
    const target = targetRef.current
    const form = target?.querySelector<HTMLInputElement>("input")?.form
    if (form == null) return
    const onFormReset = (event: Event): void => {
      // Microtasks can run before React's delegated onReset and native checked.
      const timer = window.setTimeout(() => {
        timers.current.delete(timer)
        if (
          event.defaultPrevented ||
          !target?.isConnected ||
          target.querySelector<HTMLInputElement>("input")?.form !== form
        )
          return
        reset.current()
      }, 0)
      timers.current.add(timer)
    }
    form.addEventListener("reset", onFormReset)
    return () => form.removeEventListener("reset", onFormReset)
  })
}

/** Complete a nonactive press outside its root, retaining native label clicks. */
export function observeSegmentPointer(target: HTMLElement, pointerId: number, cancel: () => void): () => void {
  const owner = target.ownerDocument
  const finishOutside = (event: PointerEvent): void => {
    if (event.pointerId !== pointerId) return
    if (event.type === "pointercancel" || !target.contains(event.target as Node)) cancel()
  }
  owner.addEventListener("pointerup", finishOutside, true)
  owner.addEventListener("pointercancel", finishOutside, true)
  return () => {
    owner.removeEventListener("pointerup", finishOutside, true)
    owner.removeEventListener("pointercancel", finishOutside, true)
  }
}
