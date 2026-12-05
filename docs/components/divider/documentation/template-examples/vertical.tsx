import { Heading } from "@liquidify/react/heading"
import { Text } from "@liquidify/react/text"
import { Divider } from "@liquidify/react/divider"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./preview.css"

export default function ReadingStatistics() {
  return (
    <div className="divider-example divider-crossing divider-row" data-doc-example>
      <div className="divider-stop">
        <Heading as="h2" variant="subsection">Page count</Heading>
        <Text as="p" variant="title3" weight="semibold">24 pages</Text>
      </div>
      <Divider orientation="vertical" />
      <div className="divider-stop">
        <Heading as="h2" variant="subsection">Reading time</Heading>
        <Text as="p" variant="title3" weight="semibold">35 minutes</Text>
      </div>
    </div>
  )
}
