import { useState } from "react"
import { Button } from "@liquidify/react/button"
import { Menu, type MenuNode } from "@liquidify/react/menu"
import { Text } from "@liquidify/react/text"
import "@liquidify/react/styles.css"
import "./preview.css"

export default function Example() {
  const [direction, setDirection] = useState<"rtl" | "ltr">("rtl")
  const [format, setFormat] = useState("")
  const items: MenuNode[] = [
    {
      kind: "submenu",
      id: "format",
      label: "Export format",
      items: ["PDF", "CSV"].map((name) => ({
        kind: "item",
        id: name,
        label: name,
        onClick: () => setFormat(name),
      })),
    },
  ]
  const switchLabel = direction === "rtl" ? "Use left-to-right layout" : "Use right-to-left layout"
  return (
    <div className="menu-example" data-doc-example="menu" data-preview="overlay">
      <Button
        type="button"
        variant="bordered"
        aria-label={switchLabel}
        onClick={() => setDirection(direction === "rtl" ? "ltr" : "rtl")}
      >
        {switchLabel}
      </Button>
      <div className="menu-direction-demo" dir={direction}>
        <Menu style="button" label="Report actions" placement="start" items={items} />
      </div>
      <Text as="p" role="status">
        {format ? `Requested ${format} export.` : "Choose an export format."}
      </Text>
    </div>
  )
}
