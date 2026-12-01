"use client"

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
        <strong id={labelId}>Show preview</strong>
        <Toggle aria-labelledby={labelId} checked={enabled} onChange={setEnabled} />
      </div>
      {enabled && (
        <section aria-label="Message preview" className="toggle-proof">
          <strong>Field notes</strong>
          <p>The new trail map is ready for review.</p>
        </section>
      )}
    </div>
  )
}
