"use client"

import { Text } from "@liquidify/react/text"
import { Button } from "@liquidify/react/button"
import { Tooltip } from "@liquidify/react/tooltip"
import { useState } from "react"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function DuplicateReport() {
  const [count, setCount] = useState(1)

  return (
    <div data-doc-example data-preview="overlay" className="tooltip-example">
      <Text as="strong" variant="inherit" color="inherit" weight="bold">Quarterly report</Text>
      <Tooltip
        label="Create a copy in this folder"
        placement="bottom"
        trigger={
          <Button aria-label="Duplicate" variant="plain" onClick={() => setCount((previous) => previous + 1)}>
            Duplicate
          </Button>
        }
      />
      <div className="tooltip-result">
        <Text as="p" role="status">Reports in this folder: {count}</Text>
      </div>
    </div>
  )
}
