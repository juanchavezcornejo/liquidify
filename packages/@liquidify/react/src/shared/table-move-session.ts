"use client"
import { type Dispatch, type SetStateAction, useEffect, useRef } from "react"

/** Reconcile only unsubmitted moves against the complete row model, including collapsed rows. */
export function useTableMoveSession(
  rows: readonly { id: string }[],
  moving: readonly string[],
  setMoving: Dispatch<SetStateAction<readonly string[]>>,
  setStatus: Dispatch<SetStateAction<string>>,
  rejectedLabel: string,
) {
  const sourceIds = useRef<readonly string[]>([]),
    sourceInvalidated = useRef(false),
    mounted = useRef(true),
    operation = useRef(0),
    dropping = useRef(false)
  useEffect(() => {
    mounted.current = true
    const endNativeDrag = () => {
      sourceIds.current = []
      sourceInvalidated.current = false
    }
    document.addEventListener("dragend", endNativeDrag, true)
    return () => {
      mounted.current = false
      operation.current++
      document.removeEventListener("dragend", endNativeDrag, true)
      endNativeDrag()
    }
  }, [])
  useEffect(() => {
    // The caller may remove rows as part of an already submitted asynchronous drop.
    if (dropping.current) return
    const missingSource = (sources: readonly string[]) => sources.some((key) => !rows.some((row) => row.id === key))
    const invalidMove = moving.length > 0 && missingSource(moving)
    const invalidNative = sourceIds.current.length > 0 && !sourceInvalidated.current && missingSource(sourceIds.current)
    if (!invalidMove && !invalidNative) return
    if (invalidNative) sourceInvalidated.current = true
    if (invalidMove) setMoving([])
    setStatus(rejectedLabel)
  }, [rows, moving, rejectedLabel, setMoving, setStatus])
  return { sourceIds, sourceInvalidated, mounted, operation, dropping }
}
