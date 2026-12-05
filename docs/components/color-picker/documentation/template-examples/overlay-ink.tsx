import { Text } from "@liquidify/react/text"
import { useState } from "react"
import { Button } from "@liquidify/react/button"
import { ColorPicker } from "@liquidify/react/color-picker"
import "@liquidify/react/styles.css"
import "./example.css"

export default function OverlayInk() {
  const [ink, setInk] = useState("#22668c80")
  return (
    <div data-doc-example data-preview="overlay" className="color-picker-example">
      <ColorPicker label="Overlay ink" value={ink} onChange={setInk} supportsOpacity />
      <div className="color-picker-paper-pair">
        {[{ paper: "White paper", fill: "#ffffff" }, { paper: "Dark paper", fill: "#162733" }].map(({ paper, fill }) => (
          <div key={paper}>
            <svg viewBox="0 0 140 52" className="color-picker-paper" aria-hidden="true">
              <rect width="140" height="52" fill={fill} />
              <rect x="16" y="14" width="108" height="24" rx="4" fill={ink} />
            </svg>
            <Text variant="inherit" color="inherit">{paper}</Text>
          </div>
        ))}
      </div>
      <Text as="div">Selected ink <bdi dir="ltr">{ink}</bdi></Text>
      <div className="color-picker-actions">
        <Button variant="plain" type="button" aria-label="Use opaque blue" onClick={() => setInk("#22668c")}>Use opaque blue</Button>
        <Button variant="plain" type="button" aria-label="Use translucent blue" onClick={() => setInk("#22668c80")}>Use translucent blue</Button>
      </div>
    </div>
  )
}
