"use client"

import { Text } from "@liquidify/react/text"
import { Toggle } from "@liquidify/react/toggle"
import { useId, useState } from "react"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function PreviewSetting() {
  const labelId = useId()
  const [enabled, setEnabled] = useState(true)

  return (
    <div data-doc-example className="toggle-example">
      <div className="toggle-setting">
        <Text as="strong" variant="inherit" color="inherit" weight="bold" id={labelId}>Show preview</Text>
        <Toggle aria-labelledby={labelId} checked={enabled} onChange={setEnabled} />
      </div>
      {enabled && (
        <section aria-label="Message preview" className="toggle-proof">
          <Text as="strong" variant="inherit" color="inherit" weight="bold">Field notes</Text>
          <Text as="p">The new trail map is ready for review.</Text>
        </section>
      )}
    </div>
  )
}
