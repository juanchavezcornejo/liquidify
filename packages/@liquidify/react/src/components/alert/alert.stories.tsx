"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Row, Stack, StoryBlock } from "../../story-kit"
import { Button } from "../button/button"
import { TextField } from "../text-field/text-field"
import { Alert } from "./alert"

/**
 * Alert stories — the iOS-26 alert across its content shapes and action roles.
 *
 * Each trigger opens one alert variant (mirroring the demo-app "Triggers"
 * list). No in-story provider wrappers — the dark scheme is the Storybook
 * global toggle (ADR-0020).
 */
const AlertGallery = (): React.ReactElement => {
  const [open, setOpen] = useState<string | null>(null)
  const close = (): void => setOpen(null)

  return (
    <Stack>
      <StoryBlock
        title="States & Content"
        details="Triggers that present the alert in each content shape — title only, title + message, and a message with a text-field accessory."
      >
        <Row gap="var(--lq-space-12)">
          <Button variant="bordered" onClick={() => setOpen("simple")}>
            Simple
          </Button>
          <Button variant="bordered" onClick={() => setOpen("titleOnly")}>
            Title only
          </Button>
          <Button variant="bordered" onClick={() => setOpen("field")}>
            With text field
          </Button>
        </Row>
      </StoryBlock>

      <StoryBlock
        title="Roles"
        details="Default, cancel (bold, the dismiss), and destructive (red) action roles — two side by side and three stacked."
      >
        <Row gap="var(--lq-space-12)">
          <Button variant="bordered" onClick={() => setOpen("destructive")}>
            Destructive + Cancel
          </Button>
          <Button variant="bordered" onClick={() => setOpen("three")}>
            Three buttons
          </Button>
          <Button variant="bordered" onClick={() => setOpen("disabled")}>
            Disabled action
          </Button>
        </Row>
      </StoryBlock>

      <Alert
        open={open === "simple"}
        onOpenChange={close}
        title="Saved"
        message="Your changes were saved."
        actions={[{ label: "OK" }]}
      />
      <Alert open={open === "titleOnly"} onOpenChange={close} title="Bookmarked" actions={[{ label: "OK" }]} />
      <Alert
        open={open === "field"}
        onOpenChange={close}
        title="Rename"
        message="Enter a new name."
        actions={[{ label: "Cancel", role: "cancel" }, { label: "OK" }]}
      >
        <TextField variant="prominent" aria-label="Name" placeholder="Name" />
      </Alert>
      <Alert
        open={open === "destructive"}
        onOpenChange={close}
        title="Delete file?"
        message="This can’t be undone."
        actions={[
          { label: "Cancel", role: "cancel" },
          { label: "Delete", role: "destructive" },
        ]}
      />
      <Alert
        open={open === "three"}
        onOpenChange={close}
        title="Unsaved changes"
        actions={[{ label: "Save" }, { label: "Discard", role: "destructive" }, { label: "Cancel", role: "cancel" }]}
      />
      <Alert
        open={open === "disabled"}
        onOpenChange={close}
        title="Submit form?"
        message="Complete the required fields first."
        actions={[
          { label: "Cancel", role: "cancel" },
          { label: "Submit", disabled: true },
        ]}
      />
    </Stack>
  )
}

const meta = {
  title: "Presentational/Alert",
  component: AlertGallery,
} satisfies Meta<typeof AlertGallery>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
