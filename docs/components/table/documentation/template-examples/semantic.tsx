import { Text } from "@liquidify/react/text"
import { Table } from "@liquidify/react/table"
import "@liquidify/react/styles.css"
import "./layout.css"
export default function Example() {
  return (
    <div data-doc-example="semantic" className="table-example">
      <Table caption="Publication schedule">
        <thead>
          <tr>
            <th scope="col"><Text variant="inherit" color="inherit">Project</Text></th>
            <th scope="col"><Text variant="inherit" color="inherit">Next milestone</Text></th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row"><Text variant="inherit" color="inherit">Field guide</Text></th>
            <td><Text variant="inherit" color="inherit">Editorial review</Text></td>
          </tr>
          <tr>
            <th scope="row"><Text variant="inherit" color="inherit">Atlas</Text></th>
            <td><Text variant="inherit" color="inherit">Published</Text></td>
          </tr>
        </tbody>
      </Table>
    </div>
  )
}
