import { useId, useState } from "react"
import { PageControl } from "@liquidify/react/page-control"
import { Text } from "@liquidify/react/text"
import "@liquidify/react/styles.css"
import "./layout.css"

const chapters = ["الميناء", "السوق", "البرج", "الحديقة"]
const number = new Intl.NumberFormat("ar-EG")

export default function ArabicGuide() {
  const base = useId()
  const heading = useId()
  const [index, setIndex] = useState(1)
  return (
    <div data-doc-example="page-control" lang="ar" dir="rtl" className="tour-example">
      <Text as="h3" id={heading} variant="title2">
        دليل المدينة
      </Text>
      <div role="tabpanel" aria-labelledby={`${base}-tab-${index}`} tabIndex={0}>
        <Text as="p">{chapters[index]}</Text>
      </div>
      <PageControl
        id={base}
        aria-labelledby={heading}
        count={chapters.length}
        value={index}
        onChange={setIndex}
        backgroundDisplay="interacting"
        getPageLabel={(i, total) =>
          `${chapters[i]}، الفصل ${number.format(i + 1)} من ${number.format(total)}`
        }
      />
    </div>
  )
}
