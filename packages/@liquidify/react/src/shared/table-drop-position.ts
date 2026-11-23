import type { TableDropPosition } from "../components/table/table"

/** One geometric rule for native drag acceptance, native drop and pointer transfer. */
export function tableDropPosition(element: Element, clientY: number): TableDropPosition {
  const rect = element.getBoundingClientRect()
  const ratio = rect.height ? (clientY - rect.top) / rect.height : 0.5
  return ratio < 1 / 3 ? "before" : ratio > 2 / 3 ? "after" : "on"
}
