"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Icon } from "../../icon"
import { Block, StoryBlock } from "../../story-kit"
import { Button } from "../button/button"
import { Text } from "../text/text"
import { Table, type TableColumn, type TableHoverEffect, type TableSortDescriptor } from "./table"

const consumerTableLabels = {
  selection: "Selection",
  selectAll: "Select all visible rows",
  columns: "Columns",
  actions: "Actions",
  showColumn: (label: string) => `Show ${label}`,
  moveColumn: (label: string, direction: string) => `Move ${label} ${direction}`,
  resizeColumn: (label: string) => `Width of ${label}`,
  columnWidthValueText: (width: string) =>
    ({ narrow: "Narrow", regular: "Regular", medium: "Medium", wide: "Wide", extraWide: "Extra wide" })[
      width as "narrow" | "regular" | "medium" | "wide" | "extraWide"
    ],
  selectRow: (label: string) => `Select ${label}`,
  expandRow: (label: string) => `Expand ${label}`,
  collapseRow: (label: string) => `Collapse ${label}`,
  moveRow: (label: string) => `Move ${label}`,
  dropRow: (label: string, position: string) => `Drop ${position} ${label}`,
  cancelMove: "Cancel move",
  moving: "Choose a destination for the selected rows.",
  dropSucceeded: "Drop completed.",
  dropRejected: "Drop could not be completed.",
}

const meta = { title: "Controls/Table", component: Table } satisfies Meta<typeof Table>
export default meta
type Row = { id: string; name: string; count: number; children?: Row[] }
const rows: Row[] = [
  { id: "a", name: "Ada", count: 42, children: [{ id: "a1", name: "Draft", count: 1 }] },
  { id: "b", name: "Bo", count: 20 },
]
const columns: TableColumn<Row>[] = [
  {
    id: "name",
    label: "Name",
    header: "Name",
    renderCell: (row) => row.name,
    sortable: true,
    width: { ideal: "medium" },
  },
  {
    id: "count",
    label: "Count",
    header: "Count",
    renderCell: (row) => row.count,
    sortable: true,
    alignment: "numeric",
  },
]
export const Default: StoryObj<typeof meta> = {
  render: () => (
    <StoryBlock title="Content" details="Semantic table cells and contained overflow.">
      <Table<Row>
        labels={consumerTableLabels}
        getRowLabel={(row) => row.id}
        caption="Results"
        items={rows}
        columns={columns}
        getRowId={(row) => row.id}
      />
    </StoryBlock>
  ),
}
function InteractiveTable() {
  const [sort, setSort] = useState<readonly TableSortDescriptor[]>([])
  const sorted = [...rows].sort((a, b) => {
    for (const descriptor of sort) {
      const comparison = descriptor.columnId === "name" ? a.name.localeCompare(b.name) : a.count - b.count
      if (comparison) return descriptor.direction === "ascending" ? comparison : -comparison
    }
    return 0
  })
  return (
    <Table<Row>
      labels={consumerTableLabels}
      caption="Projects"
      items={sorted}
      columns={columns}
      getRowId={(row) => row.id}
      getRowLabel={(row) => row.name}
      getChildren={(row) => row.children}
      selectionMode="multiple"
      sortOrder={sort}
      onSortOrderChange={setSort}
      customizable
      variant="inset"
      alternatingRowBackgrounds
      compactPresentation="firstColumn"
      renderCompactRow={(row) => `${row.name}: ${row.count}`}
      dragDrop={{
        getDragItems: (items) => [{ type: "text/plain", data: items.map((row) => row.id).join(",") }],
        acceptedTypes: ["text/plain"],
        onDrop: () => true,
      }}
    />
  )
}
export const Interactive: StoryObj<typeof meta> = {
  render: () => (
    <StoryBlock
      title="States"
      details="Selection, sorting, disclosure, token width controls and accessible drag/drop requests."
    >
      <InteractiveTable />
    </StoryBlock>
  ),
}
export const Semantics: StoryObj<typeof meta> = {
  render: () => (
    <StoryBlock title="Content" details="Native headers, caption and embedded links.">
      <Table caption="Packages">
        <thead>
          <tr>
            <th scope="col">Package</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">@liquidify/react</th>
            <td>Ready</td>
          </tr>
        </tbody>
      </Table>
    </StoryBlock>
  ),
}

export const DisabledRows: StoryObj<typeof meta> = {
  render: () => (
    <StoryBlock title="States" details="Rows that cannot participate in selection keep native disabled controls.">
      <Table<Row>
        labels={consumerTableLabels}
        caption="Selection eligibility"
        items={rows}
        columns={columns}
        getRowId={(row) => row.id}
        getRowLabel={(row) => row.name}
        selectionMode="multiple"
        isRowSelectable={(row) => row.id !== "b"}
      />
    </StoryBlock>
  ),
}

type Country = { name: string; capital: string; continent: string; currency: string; population: number; area: number }
const countries: Country[] = [
  { name: "Afghanistan", capital: "Kabul", continent: "Asia", currency: "AFN", population: 37172386, area: 647500 },
  { name: "Albania", capital: "Tirana", continent: "Europe", currency: "ALL", population: 2866376, area: 28748 },
  { name: "Algeria", capital: "Algiers", continent: "Africa", currency: "DZD", population: 42228429, area: 2381740 },
  { name: "American Samoa", capital: "Pago Pago", continent: "Oceania", currency: "USD", population: 55465, area: 199 },
  { name: "Andorra", capital: "Andorra la Vella", continent: "Europe", currency: "EUR", population: 77006, area: 468 },
  { name: "Angola", capital: "Luanda", continent: "Africa", currency: "AOA", population: 30809762, area: 1246700 },
  {
    name: "Anguilla",
    capital: "The Valley",
    continent: "North America",
    currency: "XCD",
    population: 13254,
    area: 102,
  },
  { name: "Antarctica", capital: "", continent: "Antarctica", currency: "", population: 0, area: 14000000 },
]
const countryColumns: TableColumn<Country>[] = [
  {
    id: "name",
    header: "Name",
    label: "Name",
    sortable: true,
    width: "medium",
    renderCell: (row) => (
      <Text color="primary" weight="bold">
        {row.name}
      </Text>
    ),
  },
  { id: "capital", header: "Capital", label: "Capital", width: "medium", renderCell: (row) => row.capital },
  { id: "continent", header: "Continent", label: "Continent", width: "regular", renderCell: (row) => row.continent },
  { id: "currency", header: "Currency", label: "Currency", width: "regular", renderCell: (row) => row.currency },
  {
    id: "population",
    header: "Population",
    label: "Population",
    sortable: true,
    width: "regular",
    renderCell: (row) => row.population.toLocaleString("en-US"),
  },
  {
    id: "area",
    header: "Area",
    label: "Area",
    width: "regular",
    renderCell: (row) => row.area.toLocaleString("en-US"),
  },
  { id: "visited", header: "Visited", label: "Visited", width: "narrow", renderCell: () => "No" },
]
function WorldTable({
  title,
  dir,
  variant,
  hoverEffect,
}: {
  title?: string
  dir?: string
  variant?: "automatic" | "inset" | "bordered"
  hoverEffect?: TableHoverEffect | false
}) {
  const [sort, setSort] = useState<readonly TableSortDescriptor[]>([{ columnId: "name", direction: "ascending" }])
  const [message, setMessage] = useState("")
  const [hoveredCountry, setHoveredCountry] = useState<string | null>(null)
  const [data, setData] = useState(countries)
  const sorted = [...data].sort((a, b) => {
    for (const descriptor of sort) {
      const order = descriptor.columnId === "population" ? a.population - b.population : a.name.localeCompare(b.name)
      if (order) return descriptor.direction === "ascending" ? order : -order
    }
    return 0
  })
  return (
    <Block>
      <Table
        labels={consumerTableLabels}
        getRowLabel={(row) => row.name}
        title={title}
        dir={dir}
        variant={variant}
        hoverEffect={hoverEffect}
        onHover={(hovered, country) => setHoveredCountry(hovered ? country.name : null)}
        items={sorted}
        columns={countryColumns}
        getRowId={(row) => row.name}
        sortOrder={sort}
        onSortOrderChange={setSort}
        actions={{
          center: (
            <>
              <Button
                variant="borderless"
                leadingIcon={<Icon name="trash" />}
                aria-label="Remove last country"
                disabled={data.length === 0}
                onClick={() => {
                  setData(data.slice(0, -1))
                  setMessage("Last country removed")
                }}
              />
              <Button
                variant="borderless"
                leadingIcon={<Icon name="share" />}
                aria-label="Share countries"
                onClick={() => setMessage("Share countries requested")}
              />
            </>
          ),
          end: (
            <>
              <Button
                variant="borderless"
                leadingIcon={<Icon name="info.circle" />}
                aria-label="About countries"
                onClick={() => setMessage("Country data demonstrates table presentation")}
              />
              <Button
                variant="borderless"
                leadingIcon={<Icon name="ellipsis.circle" />}
                aria-label="More actions"
                onClick={() => setMessage("Additional actions requested")}
              />
            </>
          ),
        }}
      />
      <Text color="secondary" data-testid="table-hover-observation">
        {hoveredCountry ? `Pointer over ${hoveredCountry}` : "Pointer outside rows"}
      </Text>
      {message && <Text role="status">{message}</Text>}
    </Block>
  )
}
const worldTitle = "World"
export const World: StoryObj<typeof meta> = {
  args: { title: worldTitle, dir: "ltr", variant: "automatic", hoverEffect: "automatic" },
  argTypes: {
    hoverEffect: {
      control: "select",
      options: ["automatic", "highlight", "lift", "disabled"],
      mapping: { disabled: false },
    },
  },
  render: ({ title, dir, variant, hoverEffect }) => (
    <StoryBlock
      title="Content"
      details="Optional title and actions, accent headers, primary column content, and visual-only row hover."
    >
      <WorldTable title={title} dir={dir} variant={variant} hoverEffect={hoverEffect} />
    </StoryBlock>
  ),
}

function LocalDraft({ name }: { name: string }) {
  const [count, setCount] = useState(0)
  return (
    <button type="button" onClick={() => setCount(count + 1)}>
      {name} local {count}
    </button>
  )
}
function RowLifecycleExample() {
  const [expanded, setExpanded] = useState<readonly string[]>(["a"])
  return (
    <>
      <Button aria-label="External collapse" onClick={() => setExpanded([])}>
        External collapse
      </Button>
      <Table<Row>
        labels={consumerTableLabels}
        caption="Lifecycle"
        items={rows}
        getRowId={(row) => row.id}
        getRowLabel={(row) => row.name}
        getChildren={(row) => row.children}
        selectionMode="multiple"
        defaultValue={["a1"]}
        expandedRows={expanded}
        onExpandedRowsChange={setExpanded}
        columns={[{ id: "name", label: "Name", header: "Name", renderCell: (row) => <LocalDraft name={row.name} /> }]}
      />
    </>
  )
}
export const RowLifecycle: StoryObj<typeof meta> = { render: () => <RowLifecycleExample /> }
