"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { Row, Stack, StoryBlock } from "../../story-kit"
import { Button } from "../button/button"
import { ActionSheet } from "./action-sheet"

/**
 * ActionSheet stories — the iOS-26 `.confirmationDialog` anchored to its
 * trigger with a caret. Each trigger presents its own sheet; no in-story
 * provider wrappers (dark scheme is the Storybook global toggle, ADR-0020).
 */
const ActionSheetGallery = (): React.ReactElement => (
  <Stack>
    <StoryBlock
      title="States & Content"
      details="The basic action list (no header) and the same with a visible title + message. Click a trigger to present the anchored sheet."
    >
      <Row gap="var(--lq-space-16)">
        <ActionSheet
          trigger={<Button>Show actions</Button>}
          actions={[
            { label: "Take Photo" },
            { label: "Choose from Library" },
            { label: "Delete", role: "destructive" },
            { label: "Cancel", role: "cancel" },
          ]}
        />
        <ActionSheet
          trigger={<Button>With visible title &amp; message</Button>}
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
          trigger={<Button>Roles</Button>}
          actions={[
            { label: "Duplicate" },
            { label: "Move to Album", disabled: true },
            { label: "Delete", role: "destructive" },
            { label: "Cancel", role: "cancel" },
          ]}
        />
      </Row>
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
