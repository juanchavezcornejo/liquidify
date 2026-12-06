"use client"
import { Text, TextEditor, type TextEditorSizing } from "@liquidify/react"
import { useId } from "react"
import "@liquidify/react/styles.css"

const notes = [
  "Review the prototype.",
  "Check keyboard access.",
  "Read the empty state.",
  "Try a longer label.",
  "Compare both themes.",
  "Keep the draft intact.",
  "Record open questions.",
  "Choose the next step.",
].join("\n")

const descriptions: Record<TextEditorSizing, string> = {
  fixed: "Three rows. Scroll or resize.",
  relative: "Grow to five rows, then scroll.",
  content: "Grow to show the full text.",
}
const modes: TextEditorSizing[] = ["fixed", "relative", "content"]

export default function Example() {
  const id = useId()
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minWidth: 0 }}>
      {modes.map((sizing) => {
        const fieldId = `${id}-${sizing}`
        return (
          <div key={sizing} style={{ display: "grid", gap: "var(--lq-space-12)", minWidth: 0 }}>
            <Text id={fieldId}>{sizing}</Text>
            <TextEditor
              aria-labelledby={fieldId}
              aria-describedby={`${fieldId}-help`}
              sizing={sizing}
              minLines={3}
              maxLines={sizing === "relative" ? 5 : undefined}
              resizable={sizing === "fixed" ? "vertical" : "none"}
              defaultValue={notes}
            />
            <Text as="p" id={`${fieldId}-help`}>
              {descriptions[sizing]}
            </Text>
          </div>
        )
      })}
    </div>
  )
}
