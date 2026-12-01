import { Sidebar } from "@liquidify/react"
export default function Example() {
 return <Sidebar aria-label="Library" defaultValue="all"><Sidebar.Header>Library</Sidebar.Header><Sidebar.Section label="Browse"><Sidebar.Item aria-label="All items" value="all">All items</Sidebar.Item><Sidebar.Item aria-label="Favorites" value="favorites">Favorites</Sidebar.Item></Sidebar.Section><Sidebar.Footer><p>Signed in</p></Sidebar.Footer></Sidebar>
}
