"use client"

import { Button } from "@liquidify/react/button"
import { PageControl } from "@liquidify/react/page-control"
import { Text } from "@liquidify/react/text"
import { useId, useState } from "react"
import "@liquidify/react/styles.css"

const count = 24
const label = (index: number, total: number) => `Exposure ${index + 1} of ${total}`

export default function FilmRoll() {
  const [index, setIndex] = useState(11)
  const [narrow, setNarrow] = useState(false)
  const base = useId()
  return (
    <div style={{ display: "grid", justifyItems: "center", alignContent: "center", gap: "var(--lq-space-12)" }}>
      <Text as="div" role="tabpanel" aria-labelledby={`${base}-tab-${index}`} tabIndex={0}>
        <div style={{ display: "grid", justifyItems: "center", alignContent: "center", gap: "var(--lq-space-12)" }}>
          <Text as="p" variant="caption">
            Contact sheet
          </Text>
          <Text as="h3" variant="title2">
            {label(index, count)}
          </Text>
        </div>
      </Text>
      <div style={{ inlineSize: narrow ? "5.5rem" : "100%", display: "flex", justifyContent: "center" }}>
        <PageControl
          id={base}
          aria-label="Film roll"
          count={count}
          value={index}
          onChange={setIndex}
          getPageLabel={label}
          backgroundDisplay="always"
          size="large"
        />
      </div>
      <Button aria-label="Narrow the indicator row" aria-pressed={narrow} onClick={() => setNarrow(!narrow)}>
        Narrow the indicator row
      </Button>
    </div>
  )
}
