import { useState } from "react"
import { Button } from "@liquidify/react/button"
import { Table, type TableColumn } from "@liquidify/react/table"
import "@liquidify/react/styles.css"
import "./layout.css"

type Person = { id: string; name: string; tasks: number }

const people: readonly Person[] = [
  { id: "ada", name: "Ada", tasks: 12 },
  { id: "bo", name: "Bo", tasks: 8 },
]
const columns: readonly TableColumn<Person>[] = [
  { id: "name", header: "Name", label: "Name", renderCell: (person) => person.name },
  {
    id: "tasks",
    header: "Tasks",
    label: "Tasks",
    alignment: "numeric",
    renderCell: (person) => person.tasks,
  },
]

export default function TeamWorkload() {
  const [selected, setSelected] = useState<readonly string[]>([])
  return (
    <div data-doc-example="data" className="table-example">
      <Table
        title="Team workload"
        items={people}
        columns={columns}
        getRowId={(person) => person.id}
        getRowLabel={(person) => person.name}
        selectionMode="multiple"
        value={selected}
        onChange={setSelected}
        labels={{
          selection: "Selection",
          selectRow: (name) => `Select ${name}`,
          selectAll: "Select all visible rows",
        }}
        actions={{
          end: (
            <Button
              aria-label="Clear selection"
              disabled={!selected.length}
              onClick={() => setSelected([])}
            >
              Clear selection
            </Button>
          ),
        }}
      />
    </div>
  )
}
