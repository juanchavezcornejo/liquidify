"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Dialog } from "../components/dialog/dialog"
import { TextEditor } from "../components/text-editor/text-editor"
import { TextField } from "../components/text-field/text-field"

const meta = { title: "Audit regressions/TextField" } satisfies Meta
export default meta
type Story = StoryObj<typeof meta>

const FormFixture = () => {
  const [value, setValue] = useState("seed")
  const [cancel, setCancel] = useState(false)
  const [accept, setAccept] = useState(false)
  const [disabled, setDisabled] = useState(false)
  const [readOnly, setReadOnly] = useState(false)
  const [multiline, setMultiline] = useState(false)
  const [events, setEvents] = useState<string[]>([])
  const changed = (name: string, next: string) => setEvents((old) => [...old, `${name}:${next}`])
  const props = { disabled, readOnly }
  return (
    <main>
      <h1>Text surface reset</h1>
      <label>
        <input type="checkbox" checked={cancel} onChange={(e) => setCancel(e.target.checked)} />
        Cancel reset
      </label>
      <label>
        <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
        Parent resets controlled
      </label>
      <label>
        <input type="checkbox" checked={disabled} onChange={(e) => setDisabled(e.target.checked)} />
        Disable fields
      </label>
      <label>
        <input type="checkbox" checked={readOnly} onChange={(e) => setReadOnly(e.target.checked)} />
        Read only fields
      </label>
      <button type="button" onClick={() => setMultiline((old) => !old)}>
        Change branch
      </button>
      <form
        id="text-reset-form"
        onSubmit={(e) => e.preventDefault()}
        onReset={(e) => {
          if (cancel) e.preventDefault()
          else if (accept) setValue("seed")
        }}
      >
        <TextField
          id="reset-input"
          aria-label="Input"
          name="input"
          defaultValue="seed"
          onChange={(next) => changed("input", next)}
          {...props}
        />
        <TextField
          id="reset-textarea"
          aria-label="Textarea"
          name="textarea"
          multiline
          defaultValue="seed"
          onChange={(next) => changed("textarea", next)}
          {...props}
        />
        <TextEditor
          id="reset-editor"
          aria-label="Editor"
          name="editor"
          defaultValue="seed"
          onChange={(next) => changed("editor", next)}
          {...props}
        />
        <TextField
          id="reset-controlled"
          aria-label="Controlled"
          name="controlled"
          value={value}
          onChange={(next) => {
            setValue(next)
            changed("controlled", next)
          }}
          {...props}
        />
        {multiline ? (
          <TextField aria-label="Changing branch" multiline defaultValue="seed" />
        ) : (
          <TextField aria-label="Changing branch" defaultValue="seed" />
        )}
        <button type="reset">Reset form</button>
        <button type="button" onClick={(e) => e.currentTarget.form?.reset()}>
          Reset with API
        </button>
      </form>
      <form id="other-reset-form">
        <button type="reset">Reset other form</button>
      </form>
      <output aria-label="Events">{JSON.stringify(events)}</output>
    </main>
  )
}
export const Forms: Story = { render: () => <FormFixture /> }

const OverlayFixture = () => {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState("seed")
  return (
    <main>
      <button type="button" onClick={() => setOpen(true)}>
        Open draft
      </button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Draft form"
        actions={[{ id: "close", label: "Close draft", role: "cancel" }]}
      >
        <form onReset={() => setDraft("seed")}>
          <TextField aria-label="Dialog input" defaultValue="seed" />
          <TextField aria-label="Dialog textarea" multiline defaultValue="seed" />
          <TextEditor aria-label="Dialog editor" defaultValue="seed" />
          <TextField aria-label="Dialog controlled" value={draft} onChange={setDraft} />
          <button type="reset">Reset draft</button>
        </form>
      </Dialog>
    </main>
  )
}
export const Overlay: Story = { render: () => <OverlayFixture /> }
