"use client"

import { Code } from "@liquidify/react/code"
import { Text } from "@liquidify/react/text"
import { Toggle } from "@liquidify/react/toggle"
import { useId, useState } from "react"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function Presentations() {
  const labelId = useId()
  const [bold, setBold] = useState(true)

  return (
    <div data-doc-example className="toggle-example toggle-samples">
      <div className="toggle-sample">
        <Code>switch</Code>
        <div className="toggle-setting">
          <Text variant="inherit" color="inherit" id={labelId}>Show guides</Text>
          <Toggle aria-labelledby={labelId} defaultChecked />
        </div>
      </div>
      <div className="toggle-sample">
        <Code>button</Code>
        <div>
          <Toggle
            variant="button"
            tint="blue"
            labelProps={{ color: "primary" }}
            checked={bold}
            onChange={setBold}
          >
            Bold
          </Toggle>
        </div>
        <Text variant="inherit" color="inherit">{bold ? "Formatting on" : "Formatting off"}</Text>
      </div>
      <div className="toggle-sample">
        <Code>checkbox</Code>
        <div>
          <Toggle variant="checkbox" defaultChecked>Include notes</Toggle>
        </div>
      </div>
    </div>
  )
}
