"use client"
import {
  Children,
  type ComponentPropsWithRef,
  cloneElement,
  type DragEvent,
  isValidElement,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react"
import type { ControlProps } from "../../liquid-component-props"
import type { ExclusiveState } from "../../shared/exclusive-state"
import { defaultLabels, type TableLabels } from "../../shared/table-labels"
import { TextLabel } from "../../shared/text-label"
import { useControllableState } from "../../shared/use-controllable-state"
import { Button } from "../button/button"

export type { TableLabels } from "../../shared/table-labels"

import { TableColumnControls } from "../../shared/table-controls"
import { tableDropPosition } from "../../shared/table-drop-position"
import { tableColumns, tableColumnWidth, tableRows, tableSortOrder } from "../../shared/table-model"
import { TableRows } from "../../shared/table-rows"
/** Token steps for fixed widths and pointer/keyboard resizing. */
export const TABLE_COLUMN_WIDTHS = ["narrow", "regular", "medium", "wide", "extraWide"] as const
export type TableColumnWidth = (typeof TABLE_COLUMN_WIDTHS)[number]
export interface TableSortDescriptor {
  readonly columnId: string
  readonly direction: "ascending" | "descending"
}
export interface TableColumn<T> {
  readonly id: string
  readonly header: ReactNode
  readonly label: string
  readonly renderCell: (item: T) => ReactNode
  /** Column content alignment. @defaultValue "automatic" */
  readonly alignment?: "automatic" | "leading" | "center" | "trailing" | "numeric"
  /** Enable sort descriptor requests for this column. @defaultValue false */
  readonly sortable?: boolean
  /** Preferred width token or bounded width-token range. @defaultValue undefined */
  readonly width?:
    | TableColumnWidth
    | { readonly min?: TableColumnWidth; readonly ideal: TableColumnWidth; readonly max?: TableColumnWidth }
  /** Initial column visibility. @defaultValue "visible" */
  readonly defaultVisibility?: "visible" | "hidden"
  /** Column operations that callers cannot customize. @defaultValue [] */
  readonly disabledCustomization?: readonly ("reorder" | "resize" | "visibility")[]
}
export interface TableColumnCustomization {
  readonly order: readonly string[]
  readonly hidden: readonly string[]
  readonly widths: Readonly<Record<string, TableColumnWidth>>
}
export interface TableDragItem {
  readonly type: string
  readonly data: string
}
export type TableDropPosition = "before" | "on" | "after"
export interface TableDropRequest<T> {
  readonly items: readonly TableDragItem[]
  readonly files: readonly File[]
  readonly sourceIds: readonly string[]
  readonly target: T | null
  readonly position: TableDropPosition
  readonly operation: "copy" | "move"
}
export interface TableDragDropOptions<T> {
  /** Serialize dragged rows into transferable payloads. @defaultValue undefined */
  readonly getDragItems?: (items: readonly T[]) => readonly TableDragItem[]
  /** Accepted native data types; omitted accepts any type. @defaultValue undefined */
  readonly acceptedTypes?: readonly string[]
  /** Validate a target and row-relative insertion position. @defaultValue undefined */
  readonly canDrop?: (target: T | null, position: TableDropPosition) => boolean
  /** Accept a transfer and update caller-owned data. @defaultValue undefined */
  readonly onDrop?: (request: TableDropRequest<T>) => boolean | Promise<boolean>
}
interface TableBaseProps
  extends ControlProps<HTMLTableElement>,
    Omit<ComponentPropsWithRef<"table">, "style" | "className" | "ref" | "children" | "onChange" | "defaultValue"> {
  /** Native caption. @defaultValue undefined */
  readonly caption?: ReactNode
  /** Surface style. @defaultValue "automatic" */
  readonly variant?: "automatic" | "inset" | "bordered"
  /** Alternating row surfaces. @defaultValue false */
  readonly alternatingRowBackgrounds?: boolean
  /** Header presentation. Hidden headers retain accessible names. @defaultValue "automatic" */
  readonly columnHeaders?: "automatic" | "visible" | "hidden"
}
interface TableSemanticProps extends TableBaseProps {
  /** Native children. children role: content. @defaultValue undefined */
  readonly children?: ReactNode
  /** Typed row data is unavailable in semantic-child mode. @defaultValue undefined */
  readonly items?: never
  /** Column descriptors are unavailable in semantic-child mode. @defaultValue undefined */
  readonly columns?: never
  /** Row identity is unavailable in semantic-child mode. @defaultValue undefined */
  readonly getRowId?: never
}
export interface TableDataBaseProps<T> extends TableBaseProps {
  readonly items: readonly T[]
  readonly columns: readonly TableColumn<T>[]
  readonly getRowId: (item: T) => string
  /** Semantic children are unavailable in typed-data mode. @defaultValue undefined */
  readonly children?: never
  /** Accessible row name. @defaultValue getRowId */
  readonly getRowLabel?: (item: T) => string
  /** Child rows. @defaultValue undefined */
  readonly getChildren?: (item: T) => readonly T[] | undefined
  /** Selection eligibility. @defaultValue all rows */
  readonly isRowSelectable?: (item: T) => boolean
  /** Controlled sorting. @defaultValue undefined */
  readonly sortOrder?: readonly TableSortDescriptor[]
  /** Initial sorting. @defaultValue [] */
  readonly defaultSortOrder?: readonly TableSortDescriptor[]
  /** Caller owns data sorting. @defaultValue undefined */
  readonly onSortOrderChange?: (next: readonly TableSortDescriptor[]) => void
  /** Controlled expansion. @defaultValue undefined */
  readonly expandedRows?: readonly string[]
  /** Initial expansion. @defaultValue [] */
  readonly defaultExpandedRows?: readonly string[]
  /** Expansion callback. @defaultValue undefined */
  readonly onExpandedRowsChange?: (next: readonly string[]) => void
  /** Controlled column state. @defaultValue undefined */
  readonly columnCustomization?: TableColumnCustomization
  /** Initial column state. @defaultValue descriptor defaults */
  readonly defaultColumnCustomization?: TableColumnCustomization
  /** Column state callback. @defaultValue undefined */
  readonly onColumnCustomizationChange?: (next: TableColumnCustomization) => void
  /** Column controls. @defaultValue false */
  readonly customizable?: boolean
  /** Compact layout. @defaultValue "scroll" */
  readonly compactPresentation?: "scroll" | "firstColumn"
  /** Rich compact first-column cell. @defaultValue undefined */
  readonly renderCompactRow?: (item: T) => ReactNode
  /** Native row events and attributes. @defaultValue undefined */
  readonly getRowProps?: (item: T) => Omit<ComponentPropsWithRef<"tr">, "style" | "children">
  /** App-owned actions/context-menu controls. @defaultValue undefined */
  readonly renderRowActions?: (item: T) => ReactNode
  /** Payload transfer and accessible move actions. @defaultValue undefined */
  readonly dragDrop?: TableDragDropOptions<T>
  /** Localized feedback. @defaultValue English */
  readonly labels?: Partial<TableLabels>
}
interface TableDisplayProps<T> extends TableDataBaseProps<T> {
  /** Selection interaction mode. @defaultValue "none" */
  readonly selectionMode?: "none"
  /** Controlled selection. @defaultValue undefined */
  readonly value?: never
  /** Initial uncontrolled selection. @defaultValue null for single selection; [] for multiple selection */
  readonly defaultValue?: never
  /** Receives requested selection changes. @defaultValue undefined */
  readonly onChange?: never
}
interface TableSingleBaseProps<T> extends TableDataBaseProps<T> {
  readonly selectionMode: "single"
  /** Controlled selection. @defaultValue undefined */
  readonly value?: string | null
  /** Initial uncontrolled selection. @defaultValue null for single selection; [] for multiple selection */
  readonly defaultValue?: string | null
  /** Receives requested selection changes. @defaultValue undefined */
  readonly onChange?: (next: string | null) => void
}
interface TableMultipleBaseProps<T> extends TableDataBaseProps<T> {
  readonly selectionMode: "multiple"
  /** Controlled selection. @defaultValue undefined */
  readonly value?: readonly string[]
  /** Initial uncontrolled selection. @defaultValue null for single selection; [] for multiple selection */
  readonly defaultValue?: readonly string[]
  /** Receives requested selection changes. @defaultValue undefined */
  readonly onChange?: (next: readonly string[]) => void
}
type TableSingleProps<T> = ExclusiveState<TableSingleBaseProps<T>, "value", "defaultValue">
type TableMultipleProps<T> = ExclusiveState<TableMultipleBaseProps<T>, "value", "defaultValue">
type TableDataPropsBase<T> = TableDisplayProps<T> | TableSingleProps<T> | TableMultipleProps<T>
type TableDataProps<T> = ExclusiveState<
  ExclusiveState<
    ExclusiveState<TableDataPropsBase<T>, "sortOrder", "defaultSortOrder">,
    "expandedRows",
    "defaultExpandedRows"
  >,
  "columnCustomization",
  "defaultColumnCustomization"
>
/** Selection and each independent data-state axis accept either a value or a seed. */
export type TableProps<T = unknown> = TableSemanticProps | TableDataProps<T>
export type TableRenderRow<T> = { item: T; id: string; parent: string | null; children: readonly T[]; visible: boolean }
const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const content = (node: ReactNode) => <TextLabel color="inherit">{node}</TextLabel>
/** Native table semantics, typed data rendering, and independent controlled interaction axes. */
export function Table<T = unknown>({ ref, className = "", ...props }: TableProps<T>) {
  const {
    caption,
    children,
    variant = "automatic",
    alternatingRowBackgrounds = false,
    columnHeaders = "automatic",
    ...rest
  } = props
  const data =
    props.items !== undefined
      ? (props as TableDisplayProps<T> | TableSingleProps<T> | TableMultipleProps<T>)
      : undefined
  const {
    items: _items,
    columns: _columns,
    getRowId: _getRowId,
    getRowLabel: _getRowLabel,
    getChildren: _getChildren,
    isRowSelectable: _isRowSelectable,
    selectionMode: _mode,
    value: _value,
    defaultValue: _defaultValue,
    onChange: _onChange,
    sortOrder: _sortOrder,
    defaultSortOrder: _defaultSortOrder,
    onSortOrderChange: _onSortOrderChange,
    expandedRows: _expandedRows,
    defaultExpandedRows: _defaultExpandedRows,
    onExpandedRowsChange: _onExpandedRowsChange,
    columnCustomization: _customization,
    defaultColumnCustomization: _defaultCustomization,
    onColumnCustomizationChange: _onCustomizationChange,
    customizable: _customizable,
    compactPresentation: _compact,
    renderCompactRow: _renderCompactRow,
    getRowProps: _getRowProps,
    renderRowActions: _renderRowActions,
    dragDrop: _dragDrop,
    labels: _labels,
    ...native
  } = rest as TableDataBaseProps<T> & {
    selectionMode?: string
    value?: unknown
    defaultValue?: unknown
    onChange?: unknown
  }
  const id = useId(),
    labels = { ...defaultLabels, ...data?.labels },
    mode = data?.selectionMode ?? "none"
  const [selection, setSelection] = useControllableState<string | null | readonly string[]>({
    value: data?.value,
    defaultValue: data?.defaultValue ?? (mode === "multiple" ? [] : null),
    onChange: (next) => {
      if (data?.selectionMode === "multiple") data.onChange?.(next as readonly string[])
      else if (data?.selectionMode === "single") data.onChange?.(next as string | null)
    },
    componentName: "Table",
    propName: "value",
    shouldNotify: (a, b) => !equal(a, b),
  })
  const [sort, setSort] = useControllableState<readonly TableSortDescriptor[]>({
    value: data?.sortOrder,
    defaultValue: data?.defaultSortOrder ?? [],
    onChange: data?.onSortOrderChange,
    componentName: "Table",
    propName: "sortOrder",
    shouldNotify: (a, b) => !equal(a, b),
  })
  const [expanded, setExpanded] = useControllableState<readonly string[]>({
    value: data?.expandedRows,
    defaultValue: data?.defaultExpandedRows ?? [],
    onChange: data?.onExpandedRowsChange,
    componentName: "Table",
    propName: "expandedRows",
    shouldNotify: (a, b) => !equal(a, b),
  })
  const [custom, setCustom] = useControllableState<TableColumnCustomization>({
    value: data?.columnCustomization,
    defaultValue: data?.defaultColumnCustomization ?? {
      order: data?.columns.map((c) => c.id) ?? [],
      hidden: data?.columns.filter((c) => c.defaultVisibility === "hidden").map((c) => c.id) ?? [],
      widths: {},
    },
    onChange: data?.onColumnCustomizationChange,
    componentName: "Table",
    propName: "columnCustomization",
    shouldNotify: (a, b) => !equal(a, b),
  })
  const [moving, setMoving] = useState<readonly string[]>([]),
    [status, setStatus] = useState(""),
    [pending, setPending] = useState(false)
  const sourceIds = useRef<readonly string[]>([]),
    anchor = useRef<string | null>(null),
    mounted = useRef(true),
    operation = useRef(0),
    dropping = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      operation.current++
    }
  }, [])
  const rows = tableRows(data, expanded)
  const visibleRows = rows.filter((row) => row.visible),
    selected = new Set(Array.isArray(selection) ? selection : selection == null ? [] : [selection as string])
  const eligible = visibleRows.filter((row) => data?.isRowSelectable?.(row.item) !== false),
    columns = data?.columns ?? []
  const { order, ordered, visibleColumns } = tableColumns(columns, custom)
  const getLabel = (row: TableRenderRow<T>) => data?.getRowLabel?.(row.item) ?? row.id
  function select(row: TableRenderRow<T>, checked: boolean, range = false) {
    if (data?.isRowSelectable?.(row.item) === false || mode === "none") return
    if (mode === "single") {
      setSelection(checked ? row.id : null)
      return
    }
    let targets = [row]
    if (range && anchor.current) {
      const start = visibleRows.findIndex((r) => r.id === anchor.current),
        end = visibleRows.indexOf(row)
      if (start >= 0) targets = visibleRows.slice(Math.min(start, end), Math.max(start, end) + 1)
    }
    const next = new Set(selected)
    for (const target of targets)
      if (data?.isRowSelectable?.(target.item) !== false) {
        if (checked) next.add(target.id)
        else next.delete(target.id)
      }
    setSelection([...next])
    anchor.current = row.id
  }
  const sortColumn = (column: TableColumn<T>, additive: boolean) => setSort(tableSortOrder(sort, column.id, additive))
  function moveColumn(column: TableColumn<T>, delta: number) {
    const next = [...order],
      index = next.indexOf(column.id),
      other = index + delta
    if (
      other < 0 ||
      other >= next.length ||
      column.disabledCustomization?.includes("reorder") ||
      columns.find((c) => c.id === next[other])?.disabledCustomization?.includes("reorder")
    )
      return
    ;[next[index], next[other]] = [next[other] as string, next[index] as string]
    setCustom({ ...custom, order: next })
  }
  const width = (column: TableColumn<T>) => tableColumnWidth(column, custom.widths)
  function validDrop(target: TableRenderRow<T> | null, position: TableDropPosition, sources: readonly string[]) {
    if (
      !data?.dragDrop?.onDrop ||
      pending ||
      dropping.current ||
      data.dragDrop.canDrop?.(target?.item ?? null, position) === false
    )
      return false
    let cursor = target
    while (cursor) {
      if (sources.includes(cursor.id)) return false
      const parent = cursor.parent
      cursor = rows.find((r) => r.id === parent) ?? null
    }
    return true
  }
  function payload(sources: readonly string[]) {
    return data?.dragDrop?.getDragItems?.(rows.filter((row) => sources.includes(row.id)).map((row) => row.item)) ?? []
  }
  async function drop(
    target: TableRenderRow<T> | null,
    position: TableDropPosition,
    sources: readonly string[],
    items: readonly TableDragItem[],
    files: readonly File[] = [],
  ) {
    const onDrop = data?.dragDrop?.onDrop
    if (!onDrop || !validDrop(target, position, sources)) return
    const acceptedTypes = data?.dragDrop?.acceptedTypes
    if (
      acceptedTypes?.length &&
      !items.some((item) => acceptedTypes.includes(item.type)) &&
      !(files.length && acceptedTypes.includes("Files"))
    ) {
      setMoving([])
      sourceIds.current = []
      setStatus(labels.dropRejected)
      return
    }
    const token = ++operation.current
    dropping.current = true
    setPending(true)
    let accepted = false
    try {
      accepted = await onDrop({
        items,
        files,
        sourceIds: sources,
        target: target?.item ?? null,
        position,
        operation: sources.length ? "move" : "copy",
      })
    } catch {
      /* Localized rejection is announced below. */
    }
    if (mounted.current && token === operation.current) {
      dropping.current = false
      setPending(false)
      setMoving([])
      sourceIds.current = []
      setStatus(accepted ? labels.dropSucceeded : labels.dropRejected)
    }
  }
  function nativeDrop(event: DragEvent, target: TableRenderRow<T> | null) {
    const position = tableDropPosition(event.currentTarget, event.clientY)
    if (!validDrop(target, position, sourceIds.current)) return
    event.preventDefault()
    const items = Array.from(event.dataTransfer.types)
      .filter((type) => type !== "Files")
      .map((type) => ({ type, data: event.dataTransfer.getData(type) }))
    void drop(target, position, sourceIds.current, items, Array.from(event.dataTransfer.files))
  }
  let regionLabel = native["aria-labelledby"]
  const semantic = Children.map(children, (child) => {
    if (!isValidElement<ComponentPropsWithRef<"caption">>(child) || child.type !== "caption") return child
    const captionId = child.props.id ?? `${id}-caption`
    regionLabel ??= captionId
    return cloneElement(child, { id: captionId })
  })
  if (caption != null) regionLabel ??= `${id}-caption`
  const actions = !!data?.renderRowActions || !!data?.dragDrop
  return (
    <div className="lq-table-container" data-compact={data?.compactPresentation ?? "scroll"}>
      {data?.customizable && (
        <TableColumnControls {...{ ordered, custom, setCustom, visibleColumns, labels, moveColumn, width }} />
      )}
      {moving.length > 0 && (
        <Button
          variant="plain"
          onPress={() => {
            setMoving([])
            setStatus("")
          }}
        >
          {labels.cancelMove}
        </Button>
      )}
      {/* biome-ignore lint/a11y/useAriaPropsSupportedByRole: A named overflow wrapper receives the region role. */}
      <div
        className="lq-table-overflow"
        tabIndex={0}
        role={regionLabel || native["aria-label"] ? "region" : undefined}
        aria-labelledby={regionLabel}
        aria-label={native["aria-label"]}
      >
        <table
          {...native}
          ref={ref}
          className={`lq-table ${className}`}
          data-variant={variant}
          data-alternating={alternatingRowBackgrounds}
          data-headers={columnHeaders}
          aria-busy={pending || undefined}
        >
          {caption != null && <caption id={`${id}-caption`}>{content(caption)}</caption>}
          {data ? (
            <>
              <thead>
                <tr>
                  {mode !== "none" && (
                    <th scope="col">
                      {mode === "multiple" && columnHeaders !== "hidden" ? (
                        <input
                          type="checkbox"
                          aria-label={labels.selectAll}
                          ref={(element) => {
                            if (element)
                              element.indeterminate =
                                eligible.some((r) => selected.has(r.id)) && !eligible.every((r) => selected.has(r.id))
                          }}
                          checked={eligible.length > 0 && eligible.every((r) => selected.has(r.id))}
                          disabled={eligible.length === 0}
                          onChange={(event) => {
                            const next = new Set(selected)
                            for (const row of eligible) {
                              if (event.target.checked) next.add(row.id)
                              else next.delete(row.id)
                            }
                            setSelection([...next])
                          }}
                        />
                      ) : (
                        content(labels.selection)
                      )}
                    </th>
                  )}
                  {visibleColumns.map((column, index) => (
                    <th
                      scope="col"
                      key={column.id}
                      data-column-index={index}
                      data-width={width(column)}
                      data-align={column.alignment}
                      aria-sort={sort[0]?.columnId === column.id ? sort[0].direction : undefined}
                    >
                      {column.sortable && columnHeaders !== "hidden" ? (
                        <Button variant="plain" onClick={(event) => sortColumn(column, event.shiftKey)}>
                          {column.header}
                          {sort.find((s) => s.columnId === column.id)?.direction === "ascending"
                            ? " ↑"
                            : sort.find((s) => s.columnId === column.id)?.direction === "descending"
                              ? " ↓"
                              : null}
                        </Button>
                      ) : (
                        content(column.header)
                      )}
                    </th>
                  ))}
                  {actions && <th scope="col">{content(labels.actions)}</th>}
                </tr>
              </thead>
              <TableRows
                {...{
                  visibleRows,
                  data,
                  getLabel,
                  selected,
                  rows,
                  sourceIds,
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
                }}
              />
            </>
          ) : (
            semantic
          )}
        </table>
      </div>
      {data?.dragDrop && (
        <div className="lq-table-status" role="status" aria-live="polite">
          {status}
        </div>
      )}
    </div>
  )
}
