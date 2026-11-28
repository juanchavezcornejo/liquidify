"use client"

import { IncreaseContrast } from "@liquidify/glass"
import type { Meta, StoryObj } from "@storybook/react"
import { useRef, useState } from "react"
import { Dialog } from "../components/dialog/dialog"
import { Menu } from "../components/menu/menu"

function FocusFixture({ increasedContrast = false }: { increasedContrast?: boolean }) {
  const [open, setOpen] = useState(false),
    [refuse, setRefuse] = useState(false),
    [shown, setShown] = useState(true),
    [disabled, setDisabled] = useState(false),
    [dialog, setDialog] = useState(false),
    [count, setCount] = useState(0),
    [requests, setRequests] = useState(0)
  const editor = useRef<HTMLInputElement>(null)
  return (
    <IncreaseContrast level={increasedContrast ? "on" : "auto"}>
      <main>
        <h1>Menu focus fixture</h1>
        <button type="button" id="menu-before">
          Before menu
        </button>
        {shown && (
          <Menu
            label="Commands"
            open={open}
            disabled={disabled}
            onOpenChange={(next) => {
              setRequests((n) => n + 1)
              if (next || !refuse) setOpen(next)
            }}
            items={[
              { kind: "item", id: "run", label: "Run command", onClick: () => setCount((n) => n + 1) },
              {
                kind: "item",
                id: "keep",
                label: "Keep open",
                onClick: (event) => {
                  event.preventDefault()
                  setCount((n) => n + 1)
                },
              },
              {
                kind: "submenu",
                id: "nested",
                label: "Nested commands",
                items: [
                  {
                    kind: "item",
                    id: "nested-run",
                    label: "Run nested command",
                    onClick: () => setCount((n) => n + 1),
                  },
                ],
              },
              { kind: "item", id: "focus", label: "Focus editor", onClick: () => editor.current?.focus() },
              { kind: "item", id: "dialog", label: "Open dialog", onClick: () => setDialog(true) },
              { kind: "item", id: "remove", label: "Remove trigger", onClick: () => setShown(false) },
            ]}
          />
        )}
        <button type="button" id="menu-after">
          After menu
        </button>
        <label>
          Outside editor
          <input aria-label="Outside editor" ref={editor} />
        </label>
        <button type="button" onClick={() => setRefuse((x) => !x)}>
          Refuse close: {String(refuse)}
        </button>
        <button type="button" onClick={() => setOpen(true)}>
          Reopen
        </button>
        <button type="button" onClick={() => setDisabled((x) => !x)}>
          Toggle disabled
        </button>
        <button type="button" onClick={() => setShown((x) => !x)}>
          Toggle mount
        </button>
        <output id="menu-calls">Calls: {count}</output>
        <output id="menu-requests">Requests: {requests}</output>
        <Dialog title="Command editor" open={dialog} onOpenChange={setDialog} actions={[{ id: "done", label: "Done" }]}>
          <button type="button" id="modal-before">
            Modal before
          </button>
          <Menu label="Modal commands" items={[{ kind: "item", id: "run", label: "Modal run" }]} />
          <button type="button" id="modal-after">
            Modal after
          </button>
        </Dialog>
      </main>
    </IncreaseContrast>
  )
}
export default { title: "Audit/Menu", component: FocusFixture, args: { increasedContrast: false } } satisfies Meta<
  typeof FocusFixture
>
export const Focus: StoryObj<typeof FocusFixture> = {}
