"use client"
import type { ReactNode } from "react"
import {
  type DragEvent,
  type MutableRefObject,
  type PointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react"
import { Button } from "../components/button/button"
import type {
  TableColumn,
  TableDataBaseProps,
  TableDragItem,
  TableDropPosition,
  TableLabels,
  TableRenderRow,
} from "../components/table/table"
import { Text } from "../components/text/text"
import { Toggle } from "../components/toggle/toggle"
import { IconFrame } from "./icon-frame"
import { tableDropPosition } from "./table-drop-position"
import { useTableHover } from "./table-hover"

const content = (node: ReactNode) =>
  typeof node === "string" || typeof node === "number" ? <Text color="inherit">{node}</Text> : node
interface RowsProps<T> {
  visibleRows: TableRenderRow<T>[]
  rows: TableRenderRow<T>[]
  data: TableDataBaseProps<T>
  getLabel: (row: TableRenderRow<T>) => string
  selected: Set<string>
  sourceIds: MutableRefObject<readonly string[]>
  sourceInvalidated: MutableRefObject<boolean>
  payload: (ids: readonly string[]) => readonly TableDragItem[]
  validDrop: (row: TableRenderRow<T> | null, position: TableDropPosition, ids: readonly string[]) => boolean
  nativeDrop: (event: DragEvent, row: TableRenderRow<T> | null) => void
  mode: string
  id: string
  labels: TableLabels
  select: (row: TableRenderRow<T>, checked: boolean, range?: boolean) => void
  visibleColumns: TableColumn<T>[]
  expanded: readonly string[]
  setExpanded: (next: readonly string[]) => void
  actions: boolean
  pending: boolean
  setMoving: (next: readonly string[]) => void
  setStatus: (next: string) => void
  moving: readonly string[]
  drop: (
    row: TableRenderRow<T> | null,
    position: TableDropPosition,
    ids: readonly string[],
    items: readonly TableDragItem[],
  ) => Promise<void>
}
export function TableRows<T>({
  visibleRows,
  data,
  getLabel,
  selected,
  rows,
  sourceIds,
  sourceInvalidated,
  payload,
  validDrop,
  nativeDrop,
  mode,
  id,
  labels,
  select,
  visibleColumns,
  expanded,
  setExpanded,
  actions,
  pending,
  setMoving,
  setStatus,
  moving,
  drop,
}: RowsProps<T>) {
  const hover = useTableHover(visibleRows, data.onHover)
  const pointer = useRef<{ id: number; sources: readonly string[]; moved: boolean; element: HTMLButtonElement } | null>(
    null,
  )
  const suppressPress = useRef(false)
  const [dropTarget, setDropTarget] = useState<{ id: string; position: TableDropPosition } | null>(null)
  const releasePointer = useCallback(() => {
    const current = pointer.current
    pointer.current = null
    if (current?.element.hasPointerCapture(current.id)) current.element.releasePointerCapture(current.id)
  }, [])
  useEffect(() => () => releasePointer(), [releasePointer])
  useEffect(() => {
    if (pointer.current?.sources.some((key) => !rows.some((row) => row.id === key))) {
      releasePointer()
      suppressPress.current = true
      setDropTarget(null)
      setMoving([])
      setStatus(labels.dropRejected)
    } else if (sourceInvalidated.current) setDropTarget(null)
  }, [rows, labels.dropRejected, setMoving, setStatus, sourceInvalidated, releasePointer])
  function pointerTarget(event: PointerEvent, sources: readonly string[]) {
    const element = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("tr[data-row-id]")
    if (!element || element.closest("table") !== event.currentTarget.closest("table")) return null
    const row = rows.find((item) => item.id === element.dataset.rowId)
    const position = tableDropPosition(element, event.clientY)
    return row && validDrop(row, position, sources) ? { row, position } : null
  }
  return (
    <tbody
      onKeyDown={(event) => {
        if (event.key === "Escape" && (moving.length || pointer.current)) {
          releasePointer()
          setDropTarget(null)
          setMoving([])
          setStatus("")
          event.preventDefault()
        }
      }}
    >
      {visibleRows.map((row) => {
        const rowProps = data.getRowProps?.(row.item),
          rowName = getLabel(row)
        return (
          <tr
            {...rowProps}
            key={row.id}
            data-row-id={row.id}
            data-selected={selected.has(row.id) || undefined}
            data-drop-position={dropTarget?.id === row.id ? dropTarget.position : undefined}
            draggable={!!data.dragDrop?.getDragItems}
            onPointerEnter={(event) => {
              rowProps?.onPointerEnter?.(event)
              hover.enter(row, event.pointerType)
            }}
            onPointerLeave={(event) => {
              rowProps?.onPointerLeave?.(event)
              hover.leave(row.id, event.pointerType)
            }}
            onPointerCancel={(event) => {
              rowProps?.onPointerCancel?.(event)
              hover.leave(row.id, event.pointerType)
            }}
            onDragStart={(event) => {
              rowProps?.onDragStart?.(event)
              if (event.defaultPrevented) return
              const sources = selected.has(row.id) ? rows.filter((r) => selected.has(r.id)).map((r) => r.id) : [row.id]
              sourceIds.current = sources
              sourceInvalidated.current = false
              for (const item of payload(sources)) event.dataTransfer.setData(item.type, item.data)
              event.dataTransfer.effectAllowed = "copyMove"
            }}
            onDragEnd={(event) => {
              rowProps?.onDragEnd?.(event)
              sourceIds.current = []
              sourceInvalidated.current = false
              setDropTarget(null)
            }}
            onDragOver={(event) => {
              rowProps?.onDragOver?.(event)
              const position = tableDropPosition(event.currentTarget, event.clientY)
              if (
                !event.defaultPrevented &&
                !sourceInvalidated.current &&
                validDrop(row, position, sourceIds.current)
              ) {
                event.preventDefault()
                setDropTarget({ id: row.id, position })
              } else setDropTarget(null)
            }}
            onDragLeave={(event) => {
              rowProps?.onDragLeave?.(event)
              if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget))
                setDropTarget(null)
            }}
            onDrop={(event) => {
              setDropTarget(null)
              rowProps?.onDrop?.(event)
              if (!event.defaultPrevented) nativeDrop(event, row)
            }}
          >
            {mode !== "none" && (
              <td>
                {mode === "single" ? (
                  <input
                    type="radio"
                    name={`${id}-selection`}
                    aria-label={labels.selectRow(rowName)}
                    checked={selected.has(row.id)}
                    disabled={data.isRowSelectable?.(row.item) === false}
                    onChange={(event) => select(row, event.target.checked, false)}
                  />
                ) : (
                  <Toggle
                    variant="checkbox"
                    aria-label={labels.selectRow(rowName)}
                    checked={selected.has(row.id)}
                    disabled={data.isRowSelectable?.(row.item) === false}
                    onClick={(event) => select(row, !selected.has(row.id), event.shiftKey)}
                  />
                )}
              </td>
            )}
            {visibleColumns.map((column, index) => (
              <td key={column.id} data-column-index={index} data-align={column.alignment}>
                {index === 0 && row.children.length > 0 && (
                  <Button
                    variant="plain"
                    aria-label={expanded.includes(row.id) ? labels.collapseRow(rowName) : labels.expandRow(rowName)}
                    aria-expanded={expanded.includes(row.id)}
                    onClick={() =>
                      setExpanded(
                        expanded.includes(row.id) ? expanded.filter((key) => key !== row.id) : [...expanded, row.id],
                      )
                    }
                  >
                    <IconFrame
                      name="custom"
                      aria-hidden="true"
                      glyph={
                        <path
                          d={expanded.includes(row.id) ? "m6 9 6 6 6-6" : "m9 6 6 6-6 6"}
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        />
                      }
                    />
                  </Button>
                )}
                {index === 0 && row.parent !== null && (
                  <span className="lq-table-child-marker" aria-hidden="true">
                    <IconFrame
                      name="custom"
                      aria-hidden="true"
                      glyph={<path d="M6 4v12h12m-5-5 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2" />}
                    />
                  </span>
                )}
                <span className={index === 0 && data.renderCompactRow ? "lq-table-regular-cell" : undefined}>
                  {content(column.renderCell(row.item))}
                </span>
                {index === 0 && data.renderCompactRow && (
                  <span className="lq-table-compact-cell">{data.renderCompactRow(row.item)}</span>
                )}
              </td>
            ))}
            {actions && (
              <td>
                {data.renderRowActions?.(row.item)}
                {data.dragDrop?.getDragItems && (
                  <Button
                    aria-label={labels.moveRow(rowName)}
                    variant="plain"
                    disabled={pending}
                    className="lq-table-move-handle"
                    onPointerDown={(event) => {
                      suppressPress.current = false
                      if (event.pointerType === "mouse" || event.button !== 0) return
                      const sources = selected.has(row.id)
                        ? rows.filter((r) => selected.has(r.id)).map((r) => r.id)
                        : [row.id]
                      pointer.current = { id: event.pointerId, sources, moved: false, element: event.currentTarget }
                      event.currentTarget.setPointerCapture(event.pointerId)
                      setStatus(labels.moving)
                    }}
                    onPointerMove={(event) => {
                      if (!pointer.current || pointer.current.id !== event.pointerId) return
                      pointer.current.moved = true
                      const target = pointerTarget(event, pointer.current.sources)
                      setDropTarget(target ? { id: target.row.id, position: target.position } : null)
                    }}
                    onPointerUp={(event) => {
                      const current = pointer.current
                      if (!current || current.id !== event.pointerId) return
                      pointer.current = null
                      suppressPress.current = current.moved
                      setDropTarget(null)
                      if (!current.moved) {
                        setStatus("")
                        return
                      }
                      const target = pointerTarget(event, current.sources)
                      if (target) void drop(target.row, target.position, current.sources, payload(current.sources))
                      else {
                        setMoving([])
                        setStatus(labels.dropRejected)
                      }
                      if (event.currentTarget.hasPointerCapture(event.pointerId))
                        event.currentTarget.releasePointerCapture(event.pointerId)
                    }}
                    onPointerCancel={() => {
                      pointer.current = null
                      suppressPress.current = true
                      setDropTarget(null)
                      setMoving([])
                      setStatus("")
                    }}
                    onKeyDown={() => {
                      suppressPress.current = false
                    }}
                    onClick={() => {
                      if (suppressPress.current) {
                        suppressPress.current = false
                        return
                      }
                      setMoving(
                        selected.has(row.id) ? rows.filter((r) => selected.has(r.id)).map((r) => r.id) : [row.id],
                      )
                      setStatus(labels.moving)
                    }}
                  >
                    {labels.moveRow(rowName)}
                  </Button>
                )}
                {moving.length > 0 &&
                  (["before", "on", "after"] as const).map((position) => (
                    <Button
                      aria-label={labels.dropRow(rowName, position)}
                      key={position}
                      variant="plain"
                      disabled={!validDrop(row, position, moving)}
                      onClick={() => void drop(row, position, moving, payload(moving))}
                    >
                      {labels.dropRow(rowName, position)}
                    </Button>
                  ))}
              </td>
            )}
          </tr>
        )
      })}
    </tbody>
  )
}
