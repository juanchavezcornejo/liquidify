import { Text } from "@liquidify/react/text"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function App() {
  return (
    <section className="print-room-note" data-doc-example aria-labelledby="print-room">
      <Text as="h2" id="print-room" variant="title2" weight="semibold">Print room</Text>
      <Text as="p">Collect your proofs at the <Text as="strong" variant="inherit" color="inherit" weight="bold">east counter</Text> before closing.</Text>
      <Text as="p" variant="footnote">Open Tuesday through Saturday</Text>
    </section>
  )
}
