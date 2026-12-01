"use client"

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
        <code>switch</code>
        <div className="toggle-setting">
          <span id={labelId}>Show guides</span>
          <Toggle aria-labelledby={labelId} defaultChecked />
        </div>
      </div>
      <div className="toggle-sample">
        <code>button</code>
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
        <span>{bold ? "Formatting on" : "Formatting off"}</span>
      </div>
      <div className="toggle-sample">
        <code>checkbox</code>
        <div>
          <Toggle variant="checkbox" defaultChecked>Include notes</Toggle>
        </div>
      </div>
    </div>
  )
}
