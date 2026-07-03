"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { Row, Stack, StoryBlock } from "../../story-kit"
import { Button } from "../button/button"
import { ContextMenu, type ContextMenuItem } from "./context-menu"

/**
 * ContextMenu stories — the iOS-26 `.contextMenu` long-press/right-click/
 * keyboard menu. Each source presents its own scrim-backed menu; no in-story
 * provider wrappers (dark scheme is the Storybook global toggle, ADR-0020).
 * Long-press (~500ms hold), right-click, or focus + Enter/Space/ContextMenu
 * key to open.
 */

const BASIC_ITEMS: ContextMenuItem[] = [{ label: "Copy" }, { label: "Share" }, { label: "Delete", role: "destructive" }]

const ContextMenuGallery = (): React.ReactElement => (
  <Stack>
    <StoryBlock
      title="States & Content"
      details="A basic action list, and the same source with an optional preview render-prop that swaps in while the menu is open. Long-press, right-click, or focus + Enter/Space."
    >
      <Row gap="var(--lq-space-32)">
        <ContextMenu items={BASIC_ITEMS}>
          <Button variant="bordered">Basic menu</Button>
        </ContextMenu>
        <ContextMenu
          items={BASIC_ITEMS}
          preview={() => (
            <Button variant="borderedProminent" tint="blue">
              Floating preview
            </Button>
          )}
        >
          <Button variant="bordered">With preview</Button>
        </ContextMenu>
      </Row>
    </StoryBlock>

    <StoryBlock
      title="Roles"
      details="A destructive item (red label + icon) and a disabled item (dimmed, aria-disabled, skipped by roving focus) in a flat list."
    >
      <Row gap="var(--lq-space-32)">
        <ContextMenu items={[{ label: "Duplicate" }, { label: "Delete", role: "destructive" }]}>
          <Button variant="bordered">Destructive item</Button>
        </ContextMenu>
        <ContextMenu
          items={[
            { label: "Duplicate" },
            { label: "Move to Album", disabled: true },
            { label: "Delete", role: "destructive" },
          ]}
        >
          <Button variant="bordered">Disabled item</Button>
        </ContextMenu>
      </Row>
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
