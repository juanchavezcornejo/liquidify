"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { ActionSheet } from "../components/action-sheet/action-sheet"
import { Popover } from "../components/popover/popover"
import { Stack } from "../story-kit"

/** Real native Tab/focus and mixed pointer/keyboard regression fixture. */
const InteractionFixture = (): React.ReactElement => {
  const [open, setOpen] = useState(false)
  const [rejectClose, setRejectClose] = useState(false)
  const [cancelTab, setCancelTab] = useState(false)
  const [mounted, setMounted] = useState(true)
  const [events, setEvents] = useState<string[]>([])
  const record = (event: string): void => setEvents((previous) => [...previous, event])
  return (
    <Stack>
      <label>
        <input type="checkbox" checked={rejectClose} onChange={(event) => setRejectClose(event.target.checked)} />
        Reject close requests
      </label>
      <label>
        <input type="checkbox" checked={cancelTab} onChange={(event) => setCancelTab(event.target.checked)} />
        Cancel Tab
      </label>
      <button type="button" onClick={() => setMounted(false)}>
        Unmount target
      </button>
      {mounted ? (
        <ActionSheet
          aria-label="Photo commands"
          title="Visible heading"
          titleVisibility="visible"
          trigger={<button type="button">Open photo commands</button>}
          open={open}
          onOpenChange={(next) => {
            record(`open:${next}`)
            if (next || !rejectClose) setOpen(next)
          }}
          actions={[
            { id: "save", label: "Save", onClick: () => record("save") },
            { id: "copy", label: "Copy" },
            {
              id: "delete",
              label: "Delete",
              role: "destructive",
              onClick: (event) => {
                event.preventDefault()
                record("delete")
              },
            },
            { id: "disabled", label: "Unavailable", disabled: true },
            { id: "cancel", label: "Cancel", role: "cancel" },
          ]}
        />
      ) : null}
      <Popover aria-label="Tab panel" trigger={<button type="button">Open tab panel</button>}>
        <input
          aria-label="First field"
          onKeyDown={(event) => {
            if (cancelTab && event.key === "Tab") event.preventDefault()
          }}
        />
        <input aria-label="Last field" />
      </Popover>
      <Popover aria-label="Outer panel" trigger={<button type="button">Open outer panel</button>}>
        <button type="button">Before nested</button>
        <ActionSheet
          aria-label="Nested commands"
          trigger={<button type="button">Open nested commands</button>}
          actions={[{ id: "nested", label: "Nested action" }]}
        />
        <button type="button">After nested</button>
      </Popover>
      <button type="button">Outside target</button>
      <output data-testid="action-events">{JSON.stringify(events)}</output>
    </Stack>
  )
}

const meta = { title: "Internal/ActionSheet regressions", component: InteractionFixture } satisfies Meta<
  typeof InteractionFixture
>
export default meta
export const Interactions: StoryObj<typeof meta> = {}
