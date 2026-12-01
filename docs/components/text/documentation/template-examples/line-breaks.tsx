import { Text } from "@liquidify/react/text"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function App() {
  const title = "An evening of paper and ink"
  return (
    <div className="edition-comparison" data-doc-example>
      <div className="edition-sample">
        <Text as="p" variant="footnote" weight="semibold">Normal wrapping</Text>
        <Text as="p" variant="title2">{title}</Text>
      </div>
      <div className="edition-sample">
        <Text as="p" variant="footnote" weight="semibold">Balanced wrapping</Text>
        <Text as="p" variant="title2" wrap="balance">{title}</Text>
      </div>
    </div>
  )
}
