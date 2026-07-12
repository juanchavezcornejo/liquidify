"use client"

import type { Meta, StoryObj } from "@storybook/react"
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
  { label: "Take Photo" },
  { label: "Choose from Library" },
  { label: "Cancel", role: "cancel" },
]
const ActionSheetGallery = (): React.ReactElement => (
  <Stack>
    <StoryBlock
      title="States & Content"
      details="The basic action list (no header) and the same with a visible title + message. Click a trigger to present the anchored sheet."
    >
      <Row gap="var(--lq-space-16)">
        <ActionSheet
          trigger={<Button variant="bordered">Show actions</Button>}
          actions={[
            { label: "Take Photo" },
            { label: "Choose from Library" },
            { label: "Delete", role: "destructive" },
            { label: "Cancel", role: "cancel" },
          ]}
        />
        <ActionSheet
          trigger={<Button variant="bordered">With visible title &amp; message</Button>}
          title="Choose an option"
          message="These appear above the buttons."
          titleVisibility="visible"
          actions={[{ label: "Option A" }, { label: "Option B" }, { label: "Cancel", role: "cancel" }]}
        />
      </Row>
    </StoryBlock>

    <StoryBlock
      title="Roles"
      details="Default, destructive (red), cancel (bold), and a disabled (dimmed, skipped by roving focus) action role in a flat list."
    >
      <Row gap="var(--lq-space-16)">
        <ActionSheet
          trigger={<Button variant="bordered">Roles</Button>}
          actions={[
            { label: "Duplicate" },
            { label: "Move to Album", disabled: true },
            { label: "Delete", role: "destructive" },
            { label: "Cancel", role: "cancel" },
          ]}
        />
      </Row>
    </StoryBlock>

    <StoryBlock
      title="Layout"
      details="Four placements — the sheet anchors to the trigger's top, right, bottom, or left edge and blooms away from it (no scrim, no caret)."
    >
      <Block pad="calc(var(--lq-space-56) * 2)">
        <Grid cols={2} gap="calc(var(--lq-space-56) * 3)">
          <Stack gap="var(--lq-space-8)" align="center">
            <ActionSheet
              trigger={<Button variant="bordered">Bottom</Button>}
              actions={LAYOUT_ACTIONS}
              placement="bottom"
            />
            <Caption>bottom</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <ActionSheet trigger={<Button variant="bordered">Top</Button>} actions={LAYOUT_ACTIONS} placement="top" />
            <Caption>top</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <ActionSheet
              trigger={<Button variant="bordered">Right</Button>}
              actions={LAYOUT_ACTIONS}
              placement="right"
            />
            <Caption>right</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <ActionSheet trigger={<Button variant="bordered">Left</Button>} actions={LAYOUT_ACTIONS} placement="left" />
            <Caption>left</Caption>
          </Stack>
        </Grid>
      </Block>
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
