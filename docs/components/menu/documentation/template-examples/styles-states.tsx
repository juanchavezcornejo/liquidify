import { Menu } from "@liquidify/react/menu"
import { Text } from "@liquidify/react/text"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./preview.css"
const items = [{ kind: "item", id: "inspect", label: "Inspect project" }] as const
export default function Example() {
  return (
    <div className="menu-example" data-doc-example data-preview="overlay">
      <div className="menu-example-row">
        <div className="menu-example-stack">
          <Text as="p">menu · regular</Text>
          <Menu label="Actions" items={items} />
        </div>
        <div className="menu-example-stack">
          <Text as="p">button · small</Text>
          <Menu label="Actions" style="button" size="small" items={items} />
        </div>
        <div className="menu-example-stack">
          <Text as="p">button · regular</Text>
          <Menu label="Actions" style="button" size="regular" items={items} />
        </div>
        <div className="menu-example-stack">
          <Text as="p">Disabled trigger</Text>
          <Menu label="Unavailable actions" disabled items={items} />
        </div>
      </div>
    </div>
  )
}
