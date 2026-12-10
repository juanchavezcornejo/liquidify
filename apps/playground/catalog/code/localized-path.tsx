"use client"

import "@liquidify/react/styles.css"
import { Code } from "@liquidify/react/code"
import { Picker } from "@liquidify/react/picker"
import { Text } from "@liquidify/react/text"
import { useId, useState } from "react"

const languages = [
  { value: "en", label: "English" },
  { value: "ar", label: <Text lang="ar">العربية</Text> },
]

const directory = "preferences/accessibility/keyboard/shortcuts"

export default function LocalizedPath() {
  const labelId = useId()
  const [language, setLanguage] = useState("en")
  const path = (
    <Code dir="ltr" translate="no">
      {directory}
    </Code>
  )

  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
      <div style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
        <Text as="strong" id={labelId}>
          Instruction language
        </Text>
        <Picker
          aria-labelledby={labelId}
          items={languages}
          variant="radioGroup"
          value={language}
          onChange={setLanguage}
        />
      </div>
      <Text as="p" lang={language} dir={language === "ar" ? "rtl" : "ltr"}>
        {language === "ar" ? (
          <>افتح المجلد {path} لتعديل الاختصارات.</>
        ) : (
          <>Open the {path} folder to edit shortcuts.</>
        )}
      </Text>
    </div>
  )
}
