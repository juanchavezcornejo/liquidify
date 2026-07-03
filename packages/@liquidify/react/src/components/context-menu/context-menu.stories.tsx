"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { Icon } from "../../icon"
import { Panel, Row, Stack, StoryBlock } from "../../story-kit"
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
  { label: "Copy", icon: <Icon name="copy" /> },
  { label: "Share", icon: <Icon name="share" /> },
  { label: "Delete", role: "destructive", icon: <Icon name="trash" /> },
]

const ContextMenuGallery = (): React.ReactElement => (
  <Stack>
    <StoryBlock
      title="States & Content"
      details="A basic action list, and the same source with an optional preview render-prop that swaps in while the menu is open. Long-press, right-click, or focus + Enter/Space."
    >
      <Row gap="var(--lq-space-32)">
        <ContextMenu items={BASIC_ITEMS}>
          <Panel tint="red">
            <Text color="inherit">Basic menu</Text>
          </Panel>
        </ContextMenu>
        <ContextMenu
          items={BASIC_ITEMS}
          preview={() => (
            <Panel tint="cyan">
              <Icon name="image" />
            </Panel>
          )}
        >
          <Panel tint="blue">
            <Text color="inherit">With preview</Text>
          </Panel>
        </ContextMenu>
      </Row>
    </StoryBlock>

    <StoryBlock
      title="Roles"
      details="A destructive item (red label + icon) and a disabled item (dimmed, aria-disabled, skipped by roving focus) in a flat list."
    >
      <Row gap="var(--lq-space-32)">
        <ContextMenu
          items={[
            { label: "Duplicate", icon: <Icon name="copy" /> },
            { label: "Delete", role: "destructive", icon: <Icon name="trash" /> },
          ]}
        >
          <Panel tint="green">
            <Text color="inherit">Destructive item</Text>
          </Panel>
        </ContextMenu>
        <ContextMenu
          items={[
            { label: "Duplicate", icon: <Icon name="copy" /> },
            { label: "Move to Album", disabled: true, icon: <Icon name="folder" /> },
            { label: "Delete", role: "destructive", icon: <Icon name="trash" /> },
          ]}
        >
          <Panel tint="yellow">
            <Text color="inherit">Disabled item</Text>
          </Panel>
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
