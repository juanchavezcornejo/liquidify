import { Text } from "@liquidify/react/text"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function App() {
  return (
    <section className="print-room-note" data-doc-example aria-labelledby="catalog-reference">
      <Text as="h2" id="catalog-reference" variant="headline">Catalog reference</Text>
      <Text as="p" lineHeight="relaxed">
        Look for <Text as="em" variant="inherit" color="inherit" lang="ar" dir="rtl">ورق وحبر</Text>
        {" "}in the print catalog. Use this identifier to request the edition.
      </Text>
      <Text as="p" variant="callout">
        <Text as="code" dir="ltr" variant="inherit" color="inherit" fontDesign="monospaced" wrap="breakWord">
          PRNT2026EastCounterSpecialCollections00174
        </Text>
      </Text>
    </section>
  )
}
