"use client"

import { useState } from "react"
import { Dialog } from "../components/dialog/dialog"
import { TextEditor } from "../components/text-editor/text-editor"
import { TextField } from "../components/text-field/text-field"

function ResetFixture() {
  const [cancel, setCancel] = useState(false)
  const [accept, setAccept] = useState(false)
  const [value, setValue] = useState("owner")
  const [changes, setChanges] = useState(0)
  const [open, setOpen] = useState(false)
  const changed = () => setChanges((count) => count + 1)
  return (
    <main>
      <h1>Text surface reset</h1>
      <label>
        <input type="checkbox" checked={cancel} onChange={(e) => setCancel(e.target.checked)} />
        Cancel reset
      </label>
      <label>
        <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
        Parent resets controlled value
      </label>
      <output aria-label="Editing callbacks">{changes}</output>
      <form
        id="reset-form"
        onReset={(event) => {
          if (cancel) event.preventDefault()
          else if (accept) setValue("parent reset")
        }}
      >
        <TextEditor aria-label="Editor" name="editor" defaultValue="seed" onChange={changed} />
        <TextField aria-label="Field" name="field" defaultValue="seed" onChange={changed} />
        <TextField aria-label="Multiline field" name="multiline" multiline defaultValue="seed" onChange={changed} />
        <TextEditor
          aria-label="Controlled editor"
          name="controlled"
          value={value}
          onChange={(next) => {
            setValue(next)
            changed()
          }}
        />
        <textarea aria-label="Native baseline" name="native" defaultValue="seed" />
        <button type="reset">Reset all</button>
      </form>
      <form id="other-form">
        <button type="reset">Reset other</button>
      </form>
      <button type="button" onClick={() => setOpen(true)}>
        Open dialog
      </button>
      <Dialog
        title="Reset draft"
        open={open}
        onOpenChange={setOpen}
        actions={[{ id: "cancel", label: "Close", role: "cancel" }]}
      >
        <form>
          <TextEditor aria-label="Dialog editor" name="draft" defaultValue="seed" onChange={changed} />
          <button type="reset">Reset draft</button>
        </form>
      </Dialog>
    </main>
  )
}
export default { title: "Audit/TextSurfaceReset", component: ResetFixture }
export const Default = {}
