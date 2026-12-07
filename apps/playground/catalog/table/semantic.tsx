"use client"

import "@liquidify/react/styles.css"

import { Table } from "@liquidify/react"

export default function PublicationSchedule() {
  return (
    <Table caption="Publication schedule">
      <thead>
        <tr>
          <th scope="col">Project</th>
          <th scope="col">Next milestone</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">Field guide</th>
          <td>Editorial review</td>
        </tr>
        <tr>
          <th scope="row">Atlas</th>
          <td>Publication</td>
        </tr>
      </tbody>
    </Table>
  )
}
