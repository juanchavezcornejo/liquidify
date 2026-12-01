"use client"

import { Button } from "@liquidify/react/button"
import { Tooltip } from "@liquidify/react/tooltip"
import { useState } from "react"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function DuplicateReport() {
  const [count, setCount] = useState(1)

  return (
    <div data-doc-example data-preview="overlay" className="tooltip-example">
      <strong>Quarterly report</strong>
      <Tooltip
        label="Create a copy in this folder"
        placement="bottom"
        trigger={
          <Button aria-label="Duplicate" variant="plain" onClick={() => setCount((previous) => previous + 1)}>
            Duplicate
          </Button>
        }
      />
      <p role="status" className="tooltip-result">Reports in this folder: {count}</p>
    </div>
  )
}
