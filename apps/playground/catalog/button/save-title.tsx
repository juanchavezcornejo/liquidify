"use client"

import { Button, Form, Text, TextField } from "@liquidify/react"
import { type FormEvent, useId, useState } from "react"
import "@liquidify/react/styles.css"

export default function SaveTitle() {
  const titleId = useId()
  const [title, setTitle] = useState("Harbor study")
  const [savedTitle, setSavedTitle] = useState("")
  const [saving, setSaving] = useState(false)

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextTitle = title.trim()
    if (saving || !nextTitle) return
    setSaving(true)
    // Simulate the time needed to save a title.
    await new Promise((resolve) => setTimeout(resolve, 900))
    setSavedTitle(nextTitle)
    setSaving(false)
  }

  return (
    <form aria-label="Study title" onSubmit={save}>
      <Form>
        <Form.Body>
          <div style={{ display: "grid", gap: "var(--lq-space-16)" }}>
            <div style={{ display: "grid", gap: "var(--lq-space-4)" }}>
              <label htmlFor={titleId}>
                <Text variant="headline">Study title</Text>
              </label>
              <TextField id={titleId} value={title} onChange={setTitle} />
            </div>
            <div>
              <Button
                type="submit"
                variant="borderedProminent"
                aria-label="Save title"
                disabled={!title.trim() && !saving}
                loading={saving}
                loadingLabel="Saving title"
              >
                Save title
              </Button>
            </div>
            <Text as="p" role="status">
              {saving ? "Saving…" : savedTitle ? `Saved title: ${savedTitle}` : "No title saved yet."}
            </Text>
          </div>
        </Form.Body>
      </Form>
    </form>
  )
}
