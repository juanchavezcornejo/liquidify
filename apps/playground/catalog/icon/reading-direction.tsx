"use client"

import "@liquidify/react/styles.css"
import { Icon } from "@liquidify/react/icon"
import { Text } from "@liquidify/react/text"

function ContentsLabel({ direction, language, text }: { direction: "ltr" | "rtl"; language: string; text: string }) {
  return (
    <div
      style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "var(--lq-space-8)" }}
      dir={direction}
      lang={language}
    >
      <Icon
        name="chapter-list"
        size="large"
        glyph={
          <g transform={direction === "rtl" ? "translate(24 0) scale(-1 1)" : undefined}>
            <circle cx="4" cy="7" r="2" fill="currentColor" />
            <circle cx="4" cy="17" r="2" fill="currentColor" />
            <path d="M10 7h10M10 17h6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </g>
        }
      />
      <Text>{text}</Text>
    </div>
  )
}

export default function ChapterHeadings() {
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
      <ContentsLabel direction="ltr" language="en" text="Table of contents" />
      <ContentsLabel direction="rtl" language="ar" text="جدول المحتويات" />
    </div>
  )
}
