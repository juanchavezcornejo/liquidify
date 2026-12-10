"use client"

import "@liquidify/react/styles.css"
import { DisclosureGroup, Text } from "@liquidify/react"
export default function ArrivalInstructions() {
  return (
    <div dir="rtl" lang="ar">
      <DisclosureGroup label="تعليمات الوصول">
        <div dir="ltr" lang="en" style={{ paddingBlock: "var(--lq-space-8)" }}>
          <DisclosureGroup label="English directions">
            <Text>Use the garden entrance on Elm Street.</Text>
          </DisclosureGroup>
        </div>
      </DisclosureGroup>
    </div>
  )
}
