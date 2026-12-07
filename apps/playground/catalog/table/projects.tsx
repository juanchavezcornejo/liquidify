"use client"

import "@liquidify/react/styles.css"

import { Table, type TableColumn } from "@liquidify/react"

type Project = { id: string; name: string; status: string }
const projects = [
  { id: "guide", name: "Field guide", status: "In review" },
  { id: "atlas", name: "Atlas", status: "Published" },
  { id: "notes", name: "Research notes", status: "Draft" },
]
const columns: readonly TableColumn<Project>[] = [
  { id: "name", label: "Project", header: "Project", renderCell: (project) => project.name },
  { id: "status", label: "Status", header: "Status", renderCell: (project) => project.status },
]
export default function Projects({
  variant = "inset",
  alternatingRowBackgrounds = true,
}: {
  variant?: "automatic" | "inset" | "bordered"
  alternatingRowBackgrounds?: boolean
}) {
  return (
    <Table
      caption="Publication projects"
      items={projects}
      columns={columns}
      getRowId={(project) => project.id}
      variant={variant}
      alternatingRowBackgrounds={alternatingRowBackgrounds}
    />
  )
}
