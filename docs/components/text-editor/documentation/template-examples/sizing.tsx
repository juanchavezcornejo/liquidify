import { Text } from "@liquidify/react/text"
import { useId } from "react"
import { TextEditor, type TextEditorSizing } from "@liquidify/react/text-editor"
import "@liquidify/react/styles.css"
import "./styles.css"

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
    <div data-doc-example className="docs-text-editor-example docs-text-editor-sizing">
      {modes.map((sizing) => {
        const fieldId = `${id}-${sizing}`
        return (
          <div key={sizing} className="docs-text-editor-group">
            <label htmlFor={fieldId}><Text variant="inherit" color="inherit">{sizing}</Text></label>
            <TextEditor
              id={fieldId}
              aria-describedby={`${fieldId}-help`}
              sizing={sizing}
              minLines={3}
              maxLines={sizing === "relative" ? 5 : undefined}
              resizable={sizing === "fixed" ? "vertical" : "none"}
              defaultValue={notes}
            />
            <Text as="p" id={`${fieldId}-help`}>{descriptions[sizing]}</Text>
          </div>
        )
      })}
    </div>
  )
}
