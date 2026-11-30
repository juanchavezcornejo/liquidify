"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { type ReactElement, useState } from "react"
import { ActionSheet } from "../components/action-sheet/action-sheet"
import { Alert } from "../components/alert/alert"
import { Button } from "../components/button/button"
import { Dialog } from "../components/dialog/dialog"
import { DisclosureGroup } from "../components/disclosure-group/disclosure-group"
import { Menu } from "../components/menu/menu"
import { Popover } from "../components/popover/popover"
import { Sheet } from "../components/sheet/sheet"
import { Text } from "../components/text/text"

interface LayerStoryProps {
  readonly host: "Dialog" | "Alert" | "Sheet"
  readonly initiallyOpen: boolean
  readonly initialMenu: boolean
}
const LayerComposition = ({ host, initiallyOpen, initialMenu }: LayerStoryProps): ReactElement => {
  const [open, setOpen] = useState(false)
  const [nested, setNested] = useState(false)
  const [executions, setExecutions] = useState(0)
  const [disclosureExecutions, setDisclosureExecutions] = useState(0)
  const content = (
    <>
      <Text>Action executions: {executions}</Text>
      <Text>Disclosure executions: {disclosureExecutions}</Text>
      <Popover
        defaultOpen={initiallyOpen}
        trigger={<Button aria-label="Choose option">Choose option</Button>}
        aria-label="Owned popup"
      >
        <Button aria-label="Owned action" onClick={() => setExecutions((value) => value + 1)}>
          Owned action
        </Button>
        <Button aria-label="Open nested modal" onClick={() => setNested(true)}>
          Open nested modal
        </Button>
        <Dialog
          open={nested}
          onOpenChange={setNested}
          title="Nested modal"
          actions={[{ id: "done", label: "Close nested" }]}
        >
          <Button aria-label="Nested action">Nested action</Button>
        </Dialog>
      </Popover>
      <Menu
        label="Menu commands"
        defaultOpen={initialMenu}
        items={[
          {
            kind: "item",
            id: "menu-action",
            label: "Menu action",
            onClick: () => setExecutions((value) => value + 1),
          },
        ]}
      />
      <ActionSheet
        aria-label="Commands"
        trigger={<Button aria-label="Commands">Commands</Button>}
        actions={[{ id: "perform", label: "Perform command", onClick: () => setExecutions((value) => value + 1) }]}
      />
      <DisclosureGroup label="Advanced" defaultExpanded>
        <Button aria-label="Disclosure action" onClick={() => setDisclosureExecutions((value) => value + 1)}>
          Disclosure action
        </Button>
        <Popover
          trigger={<Button aria-label="Disclosure popup">Disclosure popup</Button>}
          aria-label="Disclosure popup panel"
        >
          <Button aria-label="Disclosure popup action" onClick={() => setDisclosureExecutions((value) => value + 1)}>
            Disclosure popup action
          </Button>
        </Popover>
      </DisclosureGroup>
    </>
  )
  return (
    <>
      <Button aria-label="Launch host" onClick={() => setOpen(true)}>
        Launch host
      </Button>
      {host === "Dialog" ? (
        <Dialog open={open} onOpenChange={setOpen} title="Host modal" actions={[{ id: "done", label: "Done" }]}>
          {content}
        </Dialog>
      ) : host === "Alert" ? (
        <Alert open={open} onOpenChange={setOpen} title="Host modal" actions={[{ id: "done", label: "Done" }]}>
          {content}
        </Alert>
      ) : (
        <Sheet
          resizeLabel={"Resize sheet"}
          getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
          open={open}
          onOpenChange={setOpen}
          aria-label="Host modal"
        >
          {content}
        </Sheet>
      )}
    </>
  )
}
const meta = {
  title: "Shared/Presentation Layers",
  component: LayerComposition,
  args: { host: "Dialog", initiallyOpen: false, initialMenu: false },
} satisfies Meta<typeof LayerComposition>
export default meta
type Story = StoryObj<typeof meta>
export const DialogOwned: Story = {}
export const DialogInitiallyOpen: Story = { args: { initiallyOpen: true } }
export const AlertOwned: Story = { args: { host: "Alert" } }
export const AlertInitiallyOpen: Story = { args: { host: "Alert", initiallyOpen: true } }
export const SheetOwned: Story = { args: { host: "Sheet" } }
export const SheetInitiallyOpen: Story = { args: { host: "Sheet", initiallyOpen: true } }

export const DialogInitiallyOpenMenu: Story = { args: { initialMenu: true } }
