"use client"

import { Children, type ComponentPropsWithRef, cloneElement, isValidElement, type ReactNode } from "react"
import { Button } from "../components/button/button"
import type { TableColumn, TableColumnWidth, TableRenderRow, TableSortDescriptor } from "../components/table/table"
import { Toggle } from "../components/toggle/toggle"
import { IconFrame } from "./icon-frame"
import type { TableLabels } from "./table-labels"
import { TextLabel } from "./text-label"

interface TableHeadProps<T> {
  mode: string
  columnHeaders: "automatic" | "visible" | "hidden"
  labels: TableLabels
  eligible: TableRenderRow<T>[]
  selected: Set<string>
  setSelection: (next: readonly string[]) => void
  visibleColumns: TableColumn<T>[]
  width: (column: TableColumn<T>) => TableColumnWidth | undefined
  sort: readonly TableSortDescriptor[]
  sortColumn: (column: TableColumn<T>, additive: boolean) => void
  actions: boolean
}

/** Table-owned column headers and selection controls, shared by its data states. */
export function TableHead<T>({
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
}: TableHeadProps<T>) {
  return (
    <thead>
      <tr>
        {mode !== "none" && (
          <th scope="col">
            {mode === "multiple" && columnHeaders !== "hidden" ? (
              <Toggle
                variant="checkbox"
                aria-label={labels.selectAll}
                indeterminate={
                  eligible.some((row) => selected.has(row.id)) && eligible.some((row) => !selected.has(row.id))
                }
                checked={eligible.length > 0 && eligible.every((r) => selected.has(r.id))}
                disabled={eligible.length === 0}
                onChange={(checked) => {
                  const next = new Set(selected)
                  for (const row of eligible) {
                    if (checked) next.add(row.id)
                    else next.delete(row.id)
                  }
                  setSelection([...next])
                }}
              />
            ) : (
              <TextLabel color="inherit" weight="semibold">
                {labels.selection}
              </TextLabel>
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
              <Button
                aria-label={column.label}
                className="lq-table-sort"
                variant="plain"
                onClick={(event) => sortColumn(column, event.shiftKey)}
              >
                <TextLabel color="inherit" weight="semibold">
                  {column.header}
                </TextLabel>
                {sort.some((entry) => entry.columnId === column.id) && (
                  <IconFrame
                    name="custom"
                    aria-hidden="true"
                    glyph={
                      <path
                        d={
                          sort.find((entry) => entry.columnId === column.id)?.direction === "ascending"
                            ? "m6 15 6-6 6 6"
                            : "m6 9 6 6 6-6"
                        }
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      />
                    }
                  />
                )}
              </Button>
            ) : (
              <TextLabel color="inherit" weight="semibold">
                {column.header}
              </TextLabel>
            )}
          </th>
        ))}
        {actions && (
          <th scope="col">
            {
              <TextLabel color="inherit" weight="semibold">
                {labels.actions}
              </TextLabel>
            }
          </th>
        )}
      </tr>
    </thead>
  )
}

/** Optional table-local composition; no toolbar keyboard model or navigation landmark. */
export function TableBar({
  title,
  actions,
  id,
}: {
  title?: string
  actions?: { readonly center?: ReactNode; readonly end?: ReactNode }
  id: string
}) {
  const hasContent = (node: ReactNode) =>
    Children.toArray(node).some((child) => typeof child !== "string" || child.trim().length > 0)
  const hasTitle = !!title?.trim()
  const hasCenter = hasContent(actions?.center)
  const hasEnd = hasContent(actions?.end)
  if (!hasTitle && !hasCenter && !hasEnd) return null
  return (
    <div className="lq-table-bar">
      {hasTitle && (
        <TextLabel id={id} className="lq-table-title" weight="bold" color="primary">
          {title}
        </TextLabel>
      )}
      {hasCenter && <div className="lq-table-actions-center">{actions?.center}</div>}
      {hasEnd && <div className="lq-table-actions-end">{actions?.end}</div>}
    </div>
  )
}

/** Preserve native semantic captions while supplying a stable accessible name. */
export function tableCaption(children: ReactNode, id: string) {
  let captionLabel: string | undefined
  const semantic = Children.map(children, (child) => {
    if (!isValidElement<ComponentPropsWithRef<"caption">>(child) || child.type !== "caption") return child
    const captionId = child.props.id ?? `${id}-caption`
    captionLabel ??= captionId
    return cloneElement(child, { id: captionId })
  })
  return { semantic, captionLabel }
}
