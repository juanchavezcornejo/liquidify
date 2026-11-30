"use client"
import {
  type ComponentPropsWithRef,
  type DragEvent,
  type ReactElement,
  type ReactNode,
  useId,
  useRef,
  useState,
} from "react"
import type { ControlProps } from "../../liquid-component-props"
import { requireText } from "../../shared/consumer-text"
import type { ExclusiveState } from "../../shared/exclusive-state"
import { tableConsumerText } from "../../shared/table-consumer-text"
import type { TableLabels } from "../../shared/table-labels"
import { TextLabel } from "../../shared/text-label"
import { useControllableState } from "../../shared/use-controllable-state"
import { Button } from "../button/button"

export type { TableLabels } from "../../shared/table-labels"

import type {
  TableCallableDisplayProps,
  TableCallableMultipleProps,
  TableCallableSingleProps,
} from "../../shared/table-callable-props"
import { TableColumnControls } from "../../shared/table-controls"
import { useTableDataState } from "../../shared/table-data-state"
import { tableDropPosition } from "../../shared/table-drop-position"
import { TableBar, TableHead, tableCaption } from "../../shared/table-head"
import { tableColumns, tableColumnWidth, tableRows, tableSortOrder } from "../../shared/table-model"
import { useTableMoveSession } from "../../shared/table-move-session"
import { TableRows } from "../../shared/table-rows"
import { tableSelection } from "../../shared/table-selection"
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
/** Table-row adaptations of SwiftUI hover presentation. */
export type TableHoverEffect = "automatic" | "highlight" | "lift"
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
    Omit<
      ComponentPropsWithRef<"table">,
      "style" | "className" | "ref" | "children" | "onChange" | "defaultValue" | "title"
    > {
  /** Visible table-local title, replacing the native HTML tooltip attribute. @defaultValue undefined */
  readonly title?: string
  /** Optional caller-owned controls, composed above the scrolling table. @defaultValue undefined */
  readonly actions?: {
    /** Centered action group; wraps in compact containers. @defaultValue undefined */
    readonly center?: ReactNode
    /** Logically trailing action group. @defaultValue undefined */
    readonly end?: ReactNode
  }
  /**
   * Row hover presentation. Automatic uses highlight; false disables only visuals.
   * Lift adds block-axis scale and shadow; reduced motion retains the static surface.
   * These are web adaptations, without native cursor morphing or gaze effects.
   * @defaultValue "automatic"
   */
  readonly hoverEffect?: TableHoverEffect | false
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
  /** Semantic rows retain caller-owned native pointer handlers. @defaultValue undefined */
  readonly onHover?: never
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
  /**
   * Observe non-touch row entry (true) and exit (false), independently of hoverEffect.
   * Descendant transitions do not notify; cancellation, removal, collapse or unmount
   * clears an observed row. The callback receives the current typed row item.
   * @defaultValue undefined
   */
  readonly onHover?: (hovered: boolean, item: T) => void
  /** Native row events and attributes. @defaultValue undefined */
  readonly getRowProps?: (item: T) => Omit<ComponentPropsWithRef<"tr">, "style" | "children">
  /** App-owned actions/context-menu controls. @defaultValue undefined */
  readonly renderRowActions?: (item: T) => ReactNode
  /** Payload transfer and accessible move actions. @defaultValue undefined */
  readonly dragDrop?: TableDragDropOptions<T>
  /** Consumer-owned text for enabled selection, hierarchy, customization and transfer features. */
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
  readonly getRowLabel: (item: T) => string
  readonly labels: Pick<TableLabels, "selection" | "selectRow">
  readonly selectionMode: "single"
  /** Controlled selection. @defaultValue undefined */
  readonly value?: string | null
  /** Initial uncontrolled selection. @defaultValue null for single selection; [] for multiple selection */
  readonly defaultValue?: string | null
  /** Receives requested selection changes. @defaultValue undefined */
  readonly onChange?: (next: string | null) => void
}
interface TableMultipleBaseProps<T> extends TableDataBaseProps<T> {
  readonly getRowLabel: (item: T) => string
  readonly labels: Pick<TableLabels, "selection" | "selectRow" | "selectAll">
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
type TableDataProps<T> = TableCustomizationProps<T> &
  ExclusiveState<
    ExclusiveState<
      ExclusiveState<TableDataPropsBase<T>, "sortOrder", "defaultSortOrder">,
      "expandedRows",
      "defaultExpandedRows"
    >,
    "columnCustomization",
    "defaultColumnCustomization"
  >
/** Selection and each independent data-state axis accept either a value or a seed. */
interface TableWithoutCustomizationProps<T> extends TableDataBaseProps<T> {
  readonly customizable?: false
}
interface TableWithCustomizationProps<T> extends TableDataBaseProps<T> {
  readonly customizable: boolean
  readonly labels: Pick<TableLabels, "columns" | "showColumn" | "moveColumn" | "resizeColumn" | "columnWidthValueText">
}
type TableCustomizationProps<T> = TableWithoutCustomizationProps<T> | TableWithCustomizationProps<T>
export type TableProps<T = unknown> = TableSemanticProps | TableDataProps<T>
export type TableRenderRow<T> = { item: T; id: string; parent: string | null; children: readonly T[]; visible: boolean }
const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const content = (node: ReactNode) => <TextLabel color="inherit">{node}</TextLabel>
/**
 * Native table semantics, typed data rendering, and independent controlled interaction axes.
 * Optional title/actions compose a local header outside horizontal scrolling. `title`
 * is visible content, not the native tooltip. Use `renderCell` with Text's color/weight
 * modifiers for primary/bold columns. hoverEffect configures row presentation; onHover
 * observes typed row boundaries without adding selection or activation behavior.
 */
export function Table<_T = unknown>(props: TableSemanticProps): ReactElement
export function Table<T = unknown>(props: TableCallableSingleProps<T>): ReactElement
export function Table<T = unknown>(props: TableCallableMultipleProps<T>): ReactElement
export function Table<T = unknown>(props: TableCallableDisplayProps<T>): ReactElement
export function Table<T = unknown>(props: TableProps<T>): ReactElement
export function Table<T = unknown>({ ref, className = "", ...props }: TableProps<T>): ReactElement {
  const {
    caption,
    title,
    actions: headerActions,
    children,
    variant = "automatic",
    alternatingRowBackgrounds = false,
    hoverEffect = "automatic",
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
    onHover: _onHover,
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
  const { sort, setSort, expanded, setExpanded, custom, setCustom } = useTableDataState(data)
  const [moving, setMoving] = useState<readonly string[]>([]),
    [status, setStatus] = useState(""),
    [pending, setPending] = useState(false)
  const anchor = useRef<string | null>(null)
  const rows = tableRows(data, expanded)
  const labels = tableConsumerText(
    data,
    mode,
    rows.some((row) => row.children.length > 0),
  )
  const { sourceIds, sourceInvalidated, mounted, operation, dropping } = useTableMoveSession(
    rows,
    moving,
    setMoving,
    setStatus,
    labels.dropRejected,
  )
  const rowIds = new Set(rows.map((row) => row.id))
  const sourcesExist = (sources: readonly string[]) => sources.every((key) => rowIds.has(key))
  const visibleRows = rows.filter((row) => row.visible),
    selected = new Set(Array.isArray(selection) ? selection : selection == null ? [] : [selection as string])
  const eligible = visibleRows.filter((row) => data?.isRowSelectable?.(row.item) !== false),
    columns = data?.columns ?? []
  const { order, ordered, visibleColumns } = tableColumns(columns, custom)
  const getLabel = (row: TableRenderRow<T>) =>
    data?.getRowLabel ? requireText(data.getRowLabel(row.item), "Table.getRowLabel") : ""
  const select = tableSelection({ data, mode, visibleRows, selected, anchor, setSelection })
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
      !sourcesExist(sources) ||
      (target !== null && !rowIds.has(target.id)) ||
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
    if (!sources.length || !sourcesExist(sources)) return []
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
    // Retain the cancelled session until dragend; an empty source list would become an external copy.
    if (sourceInvalidated.current) {
      event.preventDefault()
      return
    }
    const position = tableDropPosition(event.currentTarget, event.clientY)
    if (!validDrop(target, position, sourceIds.current)) return
    event.preventDefault()
    const items = Array.from(event.dataTransfer.types)
      .filter((type) => type !== "Files")
      .map((type) => ({ type, data: event.dataTransfer.getData(type) }))
    void drop(target, position, sourceIds.current, items, Array.from(event.dataTransfer.files))
  }
  const hasTitle = !!title?.trim()
  const { semantic, captionLabel: semanticCaptionLabel } = tableCaption(children, id)
  let captionLabel = semanticCaptionLabel
  if (caption != null) captionLabel ??= `${id}-caption`
  const fallbackLabel = captionLabel ?? (hasTitle ? `${id}-title` : undefined)
  const regionLabel = native["aria-labelledby"] ?? (native["aria-label"] ? undefined : fallbackLabel)
  const tableLabel = native["aria-labelledby"] ?? (native["aria-label"] || captionLabel ? undefined : fallbackLabel)
  const actions = !!data?.renderRowActions || !!data?.dragDrop
  return (
    <div
      className="lq-table-container"
      data-compact={data?.compactPresentation ?? "scroll"}
      data-variant={variant}
      data-hover-effect={hoverEffect === "automatic" ? "highlight" : hoverEffect}
      dir={native.dir}
    >
      <TableBar title={title} actions={headerActions} id={`${id}-title`} />
      {data?.customizable && (
        <TableColumnControls {...{ ordered, custom, setCustom, visibleColumns, labels, moveColumn, width }} />
      )}
      {moving.length > 0 && (
        <Button
          aria-label={labels.cancelMove}
          variant="plain"
          onClick={() => {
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
          data-hover-effect={hoverEffect === "automatic" ? "highlight" : hoverEffect}
          data-headers={columnHeaders}
          aria-busy={pending || undefined}
          aria-labelledby={tableLabel}
        >
          {caption != null && <caption id={`${id}-caption`}>{content(caption)}</caption>}
          {data ? (
            <>
              <TableHead
                {...{
                  mode,
                  columnHeaders,
                  labels,
                  eligible,
                  selected,
                  setSelection,
                  visibleColumns,
                  width,
                  sort,
                  sortColumn,
                  actions,
                }}
              />
              <TableRows
                {...{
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
