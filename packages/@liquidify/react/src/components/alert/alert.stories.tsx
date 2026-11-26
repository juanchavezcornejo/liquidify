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
          <Button aria-label="Simple" variant="bordered" onClick={() => setOpen("simple")}>
            Simple
          </Button>
          <Button aria-label="Title only" variant="bordered" onClick={() => setOpen("titleOnly")}>
            Title only
          </Button>
          <Button aria-label="With text field" variant="bordered" onClick={() => setOpen("field")}>
            With text field
          </Button>
        </Row>
      </StoryBlock>

      <StoryBlock
        title="Roles"
        details="Default, cancel (bold, the dismiss), and destructive (red) action roles — two side by side and three stacked."
      >
        <Row gap="var(--lq-space-12)">
          <Button aria-label="Destructive + Cancel" variant="bordered" onClick={() => setOpen("destructive")}>
            Destructive + Cancel
          </Button>
          <Button aria-label="Three buttons" variant="bordered" onClick={() => setOpen("three")}>
            Three buttons
          </Button>
          <Button aria-label="Disabled action" variant="bordered" onClick={() => setOpen("disabled")}>
            Disabled action
          </Button>
          <Button aria-label="Blocking (no dismiss)" variant="bordered" onClick={() => setOpen("blocking")}>
            Blocking (no dismiss)
          </Button>
        </Row>
      </StoryBlock>

      <Alert
        open={open === "simple"}
        onOpenChange={close}
        title="Saved"
        message="Your changes were saved."
        actions={[{ id: "ok", label: "OK" }]}
      />
      <Alert
        open={open === "titleOnly"}
        onOpenChange={close}
        title="Bookmarked"
        actions={[{ id: "ok", label: "OK" }]}
      />
      <Alert
        open={open === "field"}
        onOpenChange={close}
        title="Rename"
        message="Enter a new name."
        actions={[
          { id: "cancel", label: "Cancel", role: "cancel" },
          { id: "ok", label: "OK" },
        ]}
      >
        <TextField variant="prominent" aria-label="Name" placeholder="Name" />
      </Alert>
      <Alert
        open={open === "destructive"}
        onOpenChange={close}
        title="Delete file?"
        message="This can’t be undone."
        actions={[
          { id: "cancel", label: "Cancel", role: "cancel" },
          { id: "delete", label: "Delete", role: "destructive" },
        ]}
      />
      <Alert
        open={open === "three"}
        onOpenChange={close}
        title="Unsaved changes"
        actions={[
          { id: "save", label: "Save" },
          { id: "discard", label: "Discard", role: "destructive" },
          { id: "cancel", label: "Cancel", role: "cancel" },
        ]}
      />
      <Alert
        open={open === "disabled"}
        onOpenChange={close}
        title="Submit form?"
        message="Complete the required fields first."
        actions={[
          { id: "cancel", label: "Cancel", role: "cancel" },
          { id: "submit", label: "Submit", disabled: true },
        ]}
      />
      <Alert
        open={open === "blocking"}
        onOpenChange={close}
        dismissible={false}
        title="Signing out…"
        message="Finish signing out to continue. Escape and a scrim tap are disabled — the action is the only dismiss path."
        actions={[{ id: "done", label: "Done" }]}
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
