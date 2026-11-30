"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { type ReactElement, useEffect, useRef, useState } from "react"
import { Button } from "../components/button/button"
import { Dialog } from "../components/dialog/dialog"
import { Menu, type MenuNode } from "../components/menu/menu"
import { PageControl } from "../components/page-control/page-control"
import { Popover } from "../components/popover/popover"
import { Sheet, type SheetDetent } from "../components/sheet/sheet"
import { Tooltip } from "../components/tooltip/tooltip"
import { Stack } from "../story-kit"

const OverlayInteractions = (): ReactElement => {
  const [menuMutation, setMenuMutation] = useState(false)
  const [host, setHost] = useState(false)
  const [background, setBackground] = useState(false)
  const [page, setPage] = useState(0)
  const children: readonly MenuNode[] = menuMutation
    ? [{ kind: "item", id: "b", label: "Child B" }]
    : [
        { kind: "item", id: "a", label: "Child A" },
        { kind: "item", id: "b", label: "Child B" },
      ]
  return (
    <Stack gap="var(--lq-space-24)">
      <span id="p2-persistent-help">Persistent help</span>
      <span id="p2-persistent-error">Persistent error</span>
      <Tooltip
        trigger={
          <button type="button" aria-describedby="p2-persistent-help">
            Tooltip trigger
          </button>
        }
        label="Additional help"
        delay={30}
      />
      <button type="button">Other focus target</button>
      <Menu
        label={
          <span>
            Nested <span>commands</span>
          </span>
        }
        items={[{ kind: "submenu", id: "more", label: "More", items: children }]}
      />
      <Button aria-label="Remove active child" onClick={() => setMenuMutation(true)}>
        Remove active child
      </Button>
      <button type="button">Outside drag origin</button>
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={4}
        value={page}
        onChange={setPage}
        aria-label="Scrub pages"
        backgroundDisplay="interacting"
      />
      <output data-testid="p2-page-value">{page}</output>
      <Button aria-label="Open isolation modal" onClick={() => setHost(true)}>
        Open isolation modal
      </Button>
      <div data-testid="p2-background">
        {background ? (
          <button type="button" aria-hidden="false">
            Late background
          </button>
        ) : null}
      </div>
      <Dialog open={host} onOpenChange={setHost} title="Isolation modal" actions={[{ id: "done", label: "Done" }]}>
        <Button aria-label="Mount background content" onClick={() => setBackground(true)}>
          Mount background content
        </Button>
        <Popover trigger={<Button aria-label="Open owned popup">Open owned popup</Button>} aria-label="Owned portal">
          <button type="button">Owned popup action</button>
        </Popover>
      </Dialog>
    </Stack>
  )
}

interface ControlledSheetProps {
  readonly mode: "accept" | "reject" | "delayed" | "reject-once"
  readonly contentHeight: boolean
  readonly fractional: boolean
}
const ControlledSheet = ({ mode, contentHeight, fractional }: ControlledSheetProps): ReactElement => {
  const [open, setOpen] = useState(false)
  const [requests, setRequests] = useState(0)
  const requestCount = useRef(0)
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timeout.current !== null) clearTimeout(timeout.current)
    },
    [],
  )
  const detents: readonly SheetDetent[] = fractional ? [{ fraction: 0.5 }] : ["medium"]
  return (
    <>
      <Button aria-label="Open controlled sheet" onClick={() => setOpen(true)}>
        Open controlled sheet
      </Button>
      <output data-testid="p2-sheet-requests">{requests}</output>
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        aria-label="Controlled details"
        open={open}
        onOpenChange={(next) => {
          requestCount.current++
          setRequests(requestCount.current)
          if (mode === "accept" || (mode === "reject-once" && requestCount.current > 1)) setOpen(next)
          else if (mode === "delayed") timeout.current = setTimeout(() => setOpen(next), 250)
        }}
        height={contentHeight ? "content" : "detents"}
        detents={detents}
      >
        <p>Controlled sheet content</p>
        <button type="button">Sheet action</button>
      </Sheet>
    </>
  )
}

const meta = { title: "Shared/P2 Overlays", component: OverlayInteractions } satisfies Meta<typeof OverlayInteractions>
export default meta
type Story = StoryObj<typeof meta>
export const Interactions: Story = {}
export const SheetAccept: Story = {
  render: () => <ControlledSheet mode="accept" contentHeight={false} fractional={false} />,
}
export const SheetReject: Story = {
  render: () => <ControlledSheet mode="reject" contentHeight={false} fractional={false} />,
}
export const SheetDelayed: Story = {
  render: () => <ControlledSheet mode="delayed" contentHeight={false} fractional={false} />,
}
export const SheetRejectOnce: Story = {
  render: () => <ControlledSheet mode="reject-once" contentHeight={false} fractional={false} />,
}
export const SheetContentReject: Story = {
  render: () => <ControlledSheet mode="reject" contentHeight fractional={false} />,
}
export const SheetFractionalReject: Story = {
  render: () => <ControlledSheet mode="reject" contentHeight={false} fractional />,
}
