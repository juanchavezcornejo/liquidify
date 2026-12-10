"use client"

import { PageControl } from "@liquidify/react/page-control"
import { Text } from "@liquidify/react/text"
import { useId, useState } from "react"
import "@liquidify/react/styles.css"

const chapters = ["الميناء", "السوق", "البرج", "الحديقة"]
const number = new Intl.NumberFormat("ar-EG")

export default function ArabicGuide() {
  const base = useId()
  const heading = useId()
  const [index, setIndex] = useState(1)
  return (
    <div
      lang="ar"
      dir="rtl"
      style={{ display: "grid", justifyItems: "center", alignContent: "center", gap: "var(--lq-space-12)" }}
    >
      <Text as="h3" id={heading} variant="title2">
        دليل المدينة
      </Text>
      <Text as="div" role="tabpanel" aria-labelledby={`${base}-tab-${index}`} tabIndex={0}>
        <Text as="p">{chapters[index]}</Text>
      </Text>
      <PageControl
        id={base}
        aria-labelledby={heading}
        count={chapters.length}
        value={index}
        onChange={setIndex}
        backgroundDisplay="interacting"
        getPageLabel={(i, total) => `${chapters[i]}، الفصل ${number.format(i + 1)} من ${number.format(total)}`}
      />
    </div>
  )
}
