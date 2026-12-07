"use client"

import "@liquidify/react/styles.css"

import { Button, Table, type TableColumn, type TableSortDescriptor, Text } from "@liquidify/react"
import { useState } from "react"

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
]

export default function CountryDirectory() {
  const [data, setData] = useState(countries)
  const [sort, setSort] = useState<readonly TableSortDescriptor[]>([{ columnId: "name", direction: "ascending" }])
  const [message, setMessage] = useState("")
  const sorted = [...data].sort((a, b) => {
    for (const descriptor of sort) {
      const order = descriptor.columnId === "population" ? a.population - b.population : a.name.localeCompare(b.name)
      if (order) return descriptor.direction === "ascending" ? order : -order
    }
    return 0
  })
  const first = sorted[0]
  function removeFirst() {
    if (first) {
      setData(data.filter((country) => country.name !== first.name))
      setMessage(`${first.name} removed.`)
    }
  }
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-16)", gridTemplateColumns: "minmax(0, 1fr)" }}>
      <Table
        title="Country directory"
        caption="Sample country data"
        items={sorted}
        columns={countryColumns}
        getRowId={(country) => country.name}
        sortOrder={sort}
        onSortOrderChange={setSort}
        actions={{
          end: (
            <Button aria-label="Remove first country" disabled={!first} onClick={removeFirst}>
              Remove first country
            </Button>
          ),
        }}
      />
      <Text as="p" role="status">
        {message}
      </Text>
    </div>
  )
}
