import { useState } from "react"
import { Button } from "@liquidify/react/button"
import { ProgressIndicator } from "@liquidify/react/progress-indicator"
import { Text } from "@liquidify/react/text"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function Example() {
  const [rtl, setRtl] = useState(false)
  const action = rtl ? "Show left-to-right tracks" : "Show right-to-left tracks"

  return (
    <div className="progress-demo" data-doc-example="progress-indicator">
      <div className="progress-samples">
        <div className="progress-sample">
          <Text as="h3" variant="headline">
            Reading the list
          </Text>
          <div dir={rtl ? "rtl" : "ltr"}>
            <ProgressIndicator aria-label="Discover tracks" variant="linear">
              Total unknown
            </ProgressIndicator>
          </div>
          <Text as="p">The segment marks ongoing work while the track count is unknown.</Text>
        </div>
        <div className="progress-sample">
          <Text as="h3" variant="headline">
            Ready to import
          </Text>
          <div dir={rtl ? "rtl" : "ltr"}>
            <ProgressIndicator aria-label="Ready to import tracks" value={0}>
              0 of 5 tracks
            </ProgressIndicator>
          </div>
          <Text as="p">The empty rail has a known starting value.</Text>
        </div>
        <div className="progress-sample">
          <Text as="h3" variant="headline">
            Import underway
          </Text>
          <div dir={rtl ? "rtl" : "ltr"}>
            <ProgressIndicator aria-label="Import tracks" value={2 / 5}>
              2 of 5 tracks
            </ProgressIndicator>
          </div>
          <Text as="p">The fill starts at the leading edge and covers two fifths of the rail.</Text>
        </div>
      </div>
      <Button type="button" aria-label={action} variant="bordered" onClick={() => setRtl((previous) => !previous)}>
        {action}
      </Button>
    </div>
  )
}
