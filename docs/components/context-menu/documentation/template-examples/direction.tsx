import { Heading } from "@liquidify/react/heading"
import { Text } from "@liquidify/react/text"
import { Button } from "@liquidify/react/button"
import { useState } from "react"
import { ContextMenu } from "@liquidify/react/context-menu"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./preview.css"
export default function Example() {
  const [direction, setDirection] = useState<"rtl" | "ltr">("rtl")
  const label = direction === "rtl" ? "Use left-to-right direction" : "Use right-to-left direction"
  return (
    <div className="context-example" data-doc-example data-preview="overlay">
      <Button
        variant="plain"
        type="button"
        aria-label={label}
        onClick={() => setDirection(direction === "rtl" ? "ltr" : "rtl")}
      >
        {label}
      </Button>
      <div dir={direction} lang="ar">
        <ContextMenu
          aria-label="إجراءات المستند"
          placement="start"
          items={[
            { id: "copy", label: "نسخ المستند" },
            { id: "share", label: "مشاركة — Project 123" },
          ]}
        >
          <article className="context-card">
            <Heading as="h3">ملاحظات السفر</Heading>
            <Text as="p">Project 123</Text>
          </article>
        </ContextMenu>
      </div>
    </div>
  )
}
