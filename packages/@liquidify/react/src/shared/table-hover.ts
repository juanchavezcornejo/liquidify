"use client"

import { useEffect, useRef } from "react"
import type { TableRenderRow } from "../components/table/table"

/** Table-owned row observation, independent of CSS hover presentation. */
export function useTableHover<T>(rows: readonly TableRenderRow<T>[], onHover?: (hovered: boolean, item: T) => void) {
  const active = useRef<TableRenderRow<T> | null>(null)
  const callback = useRef(onHover)
  useEffect(() => {
    callback.current = onHover
  }, [onHover])
  useEffect(
    () => () => {
      const previous = active.current
      active.current = null
      if (previous) callback.current?.(false, previous.item)
    },
    [],
  )
  useEffect(() => {
    const previous = active.current
    if (!previous) return
    const current = rows.find((row) => row.id === previous.id)
    active.current = current ?? null
    if (!current) onHover?.(false, previous.item)
  }, [rows, onHover])
  return {
    enter(row: TableRenderRow<T>, pointerType: string) {
      if (pointerType === "touch" || active.current?.id === row.id) return
      const previous = active.current
      active.current = row
      if (previous) onHover?.(false, previous.item)
      onHover?.(true, row.item)
    },
    leave(id: string, pointerType: string) {
      if (pointerType === "touch" || active.current?.id !== id) return
      const previous = active.current
      active.current = null
      onHover?.(false, previous.item)
    },
  }
}
