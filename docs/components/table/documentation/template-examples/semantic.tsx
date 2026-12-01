import { Table } from "@liquidify/react/table"
import "@liquidify/react/styles.css"
import "./layout.css"
export default function Example() {
  return (
    <div data-doc-example="semantic" className="table-example">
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
            <td>Published</td>
          </tr>
        </tbody>
      </Table>
    </div>
  )
}
