"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useEffect, useRef, useState } from "react"
import { Icon } from "../../icon"
import { Caption, Row, Stack, StoryBlock } from "../../story-kit"
import { Button } from "../button/button"
import { Text } from "../text/text"
import { ContextMenu, type ContextMenuItem } from "./context-menu"

/**
 * ContextMenu stories — the iOS-26 `.contextMenu` long-press/right-click/
 * keyboard menu. Each source presents its own anchored menu (no scrim); no
 * in-story provider wrappers (dark scheme is the Storybook global toggle, ADR-0020).
 * Long-press (~500ms hold), right-click, or focus + Enter/Space/ContextMenu
 * key to open.
 */

const BASIC_ITEMS: ContextMenuItem[] = [
  { id: "copy", label: "Copy", icon: <Icon name="copy" /> },
  { id: "share", label: "Share", icon: <Icon name="share" /> },
  { id: "delete", label: "Delete", role: "destructive", icon: <Icon name="trash" /> },
]

// A controlled, live example — owns its own open state so `open` +
// `onOpenChange` drive presentation from a real gesture OR the external
// button, not the menu's own internal defaultOpen state.
const LiveContextMenu = (): React.ReactElement => {
  const [open, setOpen] = useState(false)
  return (
    <Stack gap="var(--lq-space-8)" align="center">
      <ContextMenu aria-label={"Context menu"} items={BASIC_ITEMS} open={open} onOpenChange={setOpen}>
        <Text color="inherit">Right-click, or use the button</Text>
      </ContextMenu>
      <Button aria-label="Open externally" variant="bordered" onClick={() => setOpen(true)}>
        Open externally
      </Button>
      <Caption>{open ? "open" : "closed"}</Caption>
    </Stack>
  )
}

const ContextMenuGallery = (): React.ReactElement => (
  <Stack>
    <StoryBlock
      title="States & Content"
      details="A basic action list, and the same source with an optional preview render-prop that swaps in while the menu is open. Long-press, right-click, or focus + Enter/Space."
    >
      <Row gap="var(--lq-space-32)">
        <ContextMenu aria-label={"Context menu"} items={BASIC_ITEMS}>
          <Text color="inherit">Basic menu</Text>
        </ContextMenu>
        <ContextMenu aria-label={"Context menu"} items={BASIC_ITEMS} preview={() => <Icon name="image" />}>
          <Text color="inherit">With preview</Text>
        </ContextMenu>
      </Row>
    </StoryBlock>

    <StoryBlock
      title="Roles"
      details="A destructive item (red label + icon) and a disabled item (dimmed, aria-disabled, skipped by roving focus) in a flat list."
    >
      <Row gap="var(--lq-space-32)">
        <ContextMenu
          aria-label={"Context menu"}
          items={[
            { id: "duplicate", label: "Duplicate", icon: <Icon name="copy" /> },
            { id: "delete", label: "Delete", role: "destructive", icon: <Icon name="trash" /> },
          ]}
        >
          <Text color="inherit">Destructive item</Text>
        </ContextMenu>
        <ContextMenu
          aria-label={"Context menu"}
          items={[
            { id: "duplicate", label: "Duplicate", icon: <Icon name="copy" /> },
            { id: "move", label: "Move to Album", disabled: true, icon: <Icon name="folder" /> },
            { id: "delete", label: "Delete", role: "destructive", icon: <Icon name="trash" /> },
          ]}
        >
          <Text color="inherit">Disabled item</Text>
        </ContextMenu>
      </Row>
    </StoryBlock>

    <StoryBlock
      title="Controlled"
      details="A live, controlled menu — open + onOpenChange round-trip through parent state; the caption mirrors the presentation state."
    >
      <LiveContextMenu />
    </StoryBlock>
  </Stack>
)

const meta = {
  title: "Presentational/ContextMenu",
  component: ContextMenuGallery,
} satisfies Meta<typeof ContextMenuGallery>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

// Isolated keyboard-ownership regression surface; the default gallery and
// existing screenshots keep their original content and geometry.
const NativeControlsContextMenu = (): React.ReactElement => {
  const [activations, setActivations] = useState(0)
  return (
    <Stack>
      <ContextMenu aria-label={"Context menu"} items={BASIC_ITEMS}>
        <Stack>
          <input aria-label="Message" />
          <textarea aria-label="Long message" />
          {/* biome-ignore lint/a11y/useSemanticElements: this regression deliberately exercises native contenteditable behavior. */}
          <div role="textbox" aria-label="Editable text" contentEditable tabIndex={0} />
          <button type="button" onClick={() => setActivations((count) => count + 1)}>
            Native action
          </button>
          <a href="#native-target">Native link</a>
          <input
            aria-label="Cancels context menu"
            onKeyDown={(event) => {
              if (event.key === "ContextMenu") event.preventDefault()
            }}
          />
        </Stack>
      </ContextMenu>
      <Caption>Activations: {activations}</Caption>
      <div id="native-target">Native destination</div>
    </Stack>
  )
}

export const NativeControls: Story = { render: () => <NativeControlsContextMenu /> }

const AuditContractsContextMenu = (): React.ReactElement => {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<readonly ContextMenuItem[]>(BASIC_ITEMS)
  const [direction, setDirection] = useState<"ltr" | "rtl">("rtl")
  const [clicks, setClicks] = useState(0),
    [submits, setSubmits] = useState(0)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  return (
    <Stack>
      <button
        type="button"
        onClick={() => {
          setItems(BASIC_ITEMS)
          setOpen(true)
          timer.current = setTimeout(
            () => setItems([{ id: "new", label: "New action" }, ...BASIC_ITEMS.slice(1, 2)]),
            600,
          )
        }}
      >
        Open then replace first
      </button>
      <button
        type="button"
        onClick={() => {
          setOpen(true)
          timer.current = setTimeout(() => setDirection((value) => (value === "rtl" ? "ltr" : "rtl")), 600)
        }}
      >
        Open then change direction
      </button>
      <div dir={direction}>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            setSubmits((value) => value + 1)
          }}
        >
          <ContextMenu items={items} open={open} onOpenChange={setOpen} aria-label="Message actions" placement="start">
            <input aria-label="Draft" defaultValue="Kept draft" />
            <button type="submit" onClick={() => setClicks((value) => value + 1)}>
              Native submit
            </button>
          </ContextMenu>
        </form>
      </div>
      <button type="button">After menu</button>
      <Caption>
        Clicks: {clicks}; submits: {submits}
      </Caption>
    </Stack>
  )
}

export const AuditContracts: Story = { render: () => <AuditContractsContextMenu /> }
