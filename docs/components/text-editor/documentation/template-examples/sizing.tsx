import { useId } from "react"
import { TextEditor, type TextEditorSizing } from "@liquidify/react/text-editor"
import "@liquidify/react/styles.css"
import "./styles.css"

const notes = "Review the prototype.\nCheck keyboard access.\nRead the empty state.\nTry a longer label.\nCompare both themes.\nKeep the draft intact.\nRecord open questions.\nChoose the next step."
const modes: TextEditorSizing[] = ["fixed", "relative", "content"]
export default function Example() {
  const id = useId()
  return <div data-doc-example className="docs-text-editor-example docs-text-editor-sizing">
    {modes.map((sizing) => <div key={sizing} className="docs-text-editor-group">
      <label htmlFor={`${id}-${sizing}`}>{sizing}</label>
      <TextEditor id={`${id}-${sizing}`} sizing={sizing} minLines={3} maxLines={sizing === "relative" ? 5 : undefined} resizable={sizing === "fixed" ? "vertical" : "none"} defaultValue={notes} />
      <p>{sizing === "fixed" ? "Three rows; scroll or resize." : sizing === "relative" ? "Grow to five rows, then scroll." : "Grow to show the full text."}</p>
    </div>)}
  </div>
}
