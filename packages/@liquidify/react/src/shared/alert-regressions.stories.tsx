"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Alert } from "../components/alert/alert"
import { TextField } from "../components/text-field/text-field"

const RegressionFixture = (): React.ReactElement => {
  const [open, setOpen] = useState(false)
  const [nested, setNested] = useState(false)
  const [draft, setDraft] = useState("seed")
  const [nativeDraft, setNativeDraft] = useState("seed")
  const [closes, setCloses] = useState(0)
  const [revision, setRevision] = useState(0)
  return (
    <section data-testid="alert-owner" dir="ltr">
      <style>{`.alert-fixture-rtl { direction: rtl; } .alert-fixture-ltr { direction: ltr; }`}</style>
      <div data-testid="alert-owner-override">
        <button type="button" onClick={() => setOpen(true)}>
          Open regression alert
        </button>
        <output data-testid="alert-close-count">{closes}</output>
        <output data-testid="alert-draft">{draft}</output>
        <Alert
          open={open}
          onOpenChange={(next) => {
            setOpen(next)
            if (!next) setCloses((count) => count + 1)
          }}
          title="Confirm the permanent deletion of your selected documents?"
          message="Please review this important message before deciding whether to keep or delete the selected documents."
          actions={[
            { id: "keep", label: "Keep all documents", role: "cancel" },
            { id: "delete", label: "Delete permanently", role: "destructive" },
          ]}
        >
          <TextField aria-label="Controlled draft" value={draft} onChange={setDraft} />
          <TextField aria-label="Uncontrolled draft" defaultValue="seed" />
          <input
            aria-label="Controlled native draft"
            value={nativeDraft}
            onChange={(event) => setNativeDraft(event.target.value)}
          />
          <input aria-label="Uncontrolled native draft" defaultValue="seed" />
          <button type="button" onClick={() => setRevision((value) => value + 1)}>
            Rerender {revision}
          </button>
          <button type="button" onClick={() => setNested(true)}>
            Open nested alert
          </button>
          <Alert
            title="Nested confirmation"
            open={nested}
            onOpenChange={setNested}
            actions={[{ id: "close", label: "Close nested" }]}
          />
        </Alert>
      </div>
    </section>
  )
}

const meta = { title: "Internal/Alert regressions", component: RegressionFixture } satisfies Meta<
  typeof RegressionFixture
>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {}
