"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Block, Caption, Grid, Row, Stack, StoryBlock } from "../../story-kit"
import { Button } from "../button/button"
import { ActionSheet, type ActionSheetAction } from "./action-sheet"

/**
 * ActionSheet stories — the iOS-26 `.confirmationDialog` anchored to its
 * trigger. Each trigger presents its own sheet; no in-story provider wrappers
 * (dark scheme is the Storybook global toggle, ADR-0020).
 */

/** Shared action fixture for the placement gallery. */
const LAYOUT_ACTIONS: ActionSheetAction[] = [
  { id: "take-photo", label: "Take Photo" },
  { id: "library", label: "Choose from Library" },
  { id: "cancel", label: "Cancel", role: "cancel" },
]
// A controlled, live example — owns its own open state so `open` +
// `onOpenChange` drive presentation from a real gesture, not the sheet's own
// internal defaultOpen state.
const LiveActionSheet = (): React.ReactElement => {
  const [open, setOpen] = useState(false)
  return (
    <Stack gap="var(--lq-space-8)" align="center">
      <ActionSheet
        aria-label="Controlled sheet"
        trigger={
          <Button aria-label="Controlled sheet" variant="bordered">
            Controlled sheet
          </Button>
        }
        open={open}
        onOpenChange={setOpen}
        actions={[
          { id: "take-photo", label: "Take Photo" },
          { id: "library", label: "Choose from Library" },
          { id: "cancel", label: "Cancel", role: "cancel" },
        ]}
      />
      <Caption>{open ? "open" : "closed"}</Caption>
    </Stack>
  )
}

const ActionSheetGallery = (): React.ReactElement => (
  <Stack>
    <StoryBlock
      title="States & Content"
      details="The basic action list (no header) and the same with a visible title + message. Click a trigger to present the anchored sheet."
    >
      <Row gap="var(--lq-space-16)">
        <ActionSheet
          aria-label="Show actions"
          trigger={
            <Button aria-label="Show actions" variant="bordered">
              Show actions
            </Button>
          }
          actions={[
            { id: "take-photo", label: "Take Photo" },
            { id: "library", label: "Choose from Library" },
            { id: "delete", label: "Delete", role: "destructive" },
            { id: "cancel", label: "Cancel", role: "cancel" },
          ]}
        />
        <ActionSheet
          aria-label="Choose an option"
          trigger={
            <Button aria-label="With visible title &amp; message" variant="bordered">
              With visible title &amp; message
            </Button>
          }
          title="Choose an option"
          message="These appear above the buttons."
          titleVisibility="visible"
          actions={[
            { id: "a", label: "Option A" },
            { id: "b", label: "Option B" },
            { id: "cancel", label: "Cancel", role: "cancel" },
          ]}
        />
      </Row>
    </StoryBlock>

    <StoryBlock
      title="Roles"
      details="Default, destructive (red), cancel (unemphasised), and a disabled (dimmed, skipped by roving focus) action role in a flat list."
    >
      <Row gap="var(--lq-space-16)">
        <ActionSheet
          aria-label="Roles"
          trigger={
            <Button aria-label="Roles" variant="bordered">
              Roles
            </Button>
          }
          actions={[
            { id: "duplicate", label: "Duplicate" },
            { id: "move", label: "Move to Album", disabled: true },
            { id: "delete", label: "Delete", role: "destructive" },
            { id: "cancel", label: "Cancel", role: "cancel" },
          ]}
        />
      </Row>
    </StoryBlock>

    <StoryBlock
      title="Layout"
      details="Four placements — the sheet anchors to the trigger's top, right, bottom, or left edge and blooms away from it (no scrim)."
    >
      <Block pad="calc(var(--lq-space-56) * 2)">
        <Grid cols={2} gap="calc(var(--lq-space-56) * 3)">
          <Stack gap="var(--lq-space-8)" align="center">
            <ActionSheet
              aria-label="Bottom"
              trigger={
                <Button aria-label="Bottom" variant="bordered">
                  Bottom
                </Button>
              }
              actions={LAYOUT_ACTIONS}
              placement="bottom"
            />
            <Caption>bottom</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <ActionSheet
              aria-label="Top"
              trigger={
                <Button aria-label="Top" variant="bordered">
                  Top
                </Button>
              }
              actions={LAYOUT_ACTIONS}
              placement="top"
            />
            <Caption>top</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <ActionSheet
              aria-label="Right"
              trigger={
                <Button aria-label="Right" variant="bordered">
                  Right
                </Button>
              }
              actions={LAYOUT_ACTIONS}
              placement="right"
            />
            <Caption>right</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <ActionSheet
              aria-label="Left"
              trigger={
                <Button aria-label="Left" variant="bordered">
                  Left
                </Button>
              }
              actions={LAYOUT_ACTIONS}
              placement="left"
            />
            <Caption>left</Caption>
          </Stack>
        </Grid>
      </Block>
    </StoryBlock>

    <StoryBlock
      title="Controlled"
      details="A live, controlled sheet — open + onOpenChange round-trip through parent state; the caption mirrors the presentation state."
    >
      <LiveActionSheet />
    </StoryBlock>
  </Stack>
)

const meta = {
  title: "Presentational/ActionSheet",
  component: ActionSheetGallery,
} satisfies Meta<typeof ActionSheetGallery>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
