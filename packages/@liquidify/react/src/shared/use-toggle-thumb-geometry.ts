"use client"

import { type RefObject, useCallback, useLayoutEffect, useRef } from "react"
import { toggleThumbCenter } from "./toggle-geometry"

/** Keep thumb measurements and delayed motion tied to committed Toggle state. */
export function useToggleThumbGeometry(
  on: boolean,
  trackRef: RefObject<HTMLButtonElement | null>,
  thumbRef: RefObject<HTMLDivElement | null>,
) {
  const resolvedOn = useRef(on)
  // Includes a synchronous parent acceptance without exposing uncommitted renders.
  useLayoutEffect(() => {
    resolvedOn.current = on
  }, [on])
  const thumbCenterPx = useCallback(
    (fraction: number) => toggleThumbCenter(trackRef.current, thumbRef.current, fraction),
    [trackRef, thumbRef],
  )
  return { resolvedOn, thumbCenterPx }
}
