"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Row, Stack, StoryBlock } from "../../story-kit"
import { Button } from "../button/button"
import { TextField } from "../text-field/text-field"
import { Dialog } from "./dialog"
// TEMPORARY (phase-5 staging): the serial lander merges
// `src/styles/phase5/dialog.css` into the aggregate `styles.css` and removes
// both this import and that file. Imported here so Storybook / e2e render the
// component locally without touching the forbidden shared `styles.css`.
import "../../styles/phase5/dialog.css"

/**
 * Dialog stories — the generic modal-dialog container across its
 * content-driven shapes and the `size` axis. No in-story provider wrappers —
 * the dark scheme is the Storybook global toggle (ADR-0020).
 *
 * PHASE-5 SCAFFOLD: minimal triggers only, wired against the skeleton
 * `Dialog`. Filled out to the full spec ## Anatomy gallery in `/implement`.
 */
const DialogGallery = (): React.ReactElement => {
  const [open, setOpen] = useState<string | null>(null)
  const close = (): void => setOpen(null)

  return (
    <Stack>
      <StoryBlock
        title="States & Content"
        details="An open two-button dialog (destructive + cancel) alongside a disabled-action variant."
      >
        <Row gap="var(--lq-space-12)">
          <Button variant="bordered" onClick={() => setOpen("destructive")}>
            Destructive + Cancel
          </Button>
          <Button variant="bordered" onClick={() => setOpen("disabled")}>
            Disabled action
          </Button>
        </Row>
      </StoryBlock>

      <StoryBlock
        title="Styles"
        details="Content-driven shapes: single-button, title-only, three-button stack, and the accessory-well case."
      >
        <Row gap="var(--lq-space-12)">
          <Button variant="bordered" onClick={() => setOpen("single")}>
            Single button
          </Button>
          <Button variant="bordered" onClick={() => setOpen("titleOnly")}>
            Title only
          </Button>
          <Button variant="bordered" onClick={() => setOpen("three")}>
            Three buttons
          </Button>
          <Button variant="bordered" onClick={() => setOpen("accessory")}>
            With text field
          </Button>
        </Row>
      </StoryBlock>

      <StoryBlock title="Sizes" details="The size axis — small · regular · large.">
        <Row gap="var(--lq-space-12)">
          <Button variant="bordered" onClick={() => setOpen("small")}>
            Small
          </Button>
          <Button variant="bordered" onClick={() => setOpen("regular")}>
            Regular
          </Button>
          <Button variant="bordered" onClick={() => setOpen("large")}>
            Large
          </Button>
        </Row>
      </StoryBlock>

      <Dialog
        open={open === "destructive"}
        onOpenChange={close}
        title="Delete file?"
        description="This can’t be undone."
        actions={[
          { id: "cancel", label: "Cancel", role: "cancel" },
          { id: "delete", label: "Delete", role: "destructive" },
        ]}
      />
      <Dialog
        open={open === "disabled"}
        onOpenChange={close}
        title="Submit form?"
        description="Complete the required fields first."
        actions={[
          { id: "cancel", label: "Cancel", role: "cancel" },
          { id: "submit", label: "Submit", disabled: true },
        ]}
      />
      <Dialog
        open={open === "single"}
        onOpenChange={close}
        title="Saved"
        description="Your changes were saved."
        actions={[{ id: "ok", label: "OK" }]}
      />
      <Dialog
        open={open === "titleOnly"}
        onOpenChange={close}
        title="Bookmarked"
        actions={[{ id: "ok", label: "OK" }]}
      />
      <Dialog
        open={open === "three"}
        onOpenChange={close}
        title="Unsaved changes"
        actions={[
          { id: "save", label: "Save" },
          { id: "discard", label: "Discard", role: "destructive" },
          { id: "cancel", label: "Cancel", role: "cancel" },
        ]}
      />
      <Dialog
        open={open === "accessory"}
        onOpenChange={close}
        title="Rename"
        description="Enter a new name."
        actions={[
          { id: "cancel", label: "Cancel", role: "cancel" },
          { id: "ok", label: "OK" },
        ]}
      >
        <TextField variant="prominent" aria-label="Name" placeholder="Name" />
      </Dialog>
      <Dialog
        open={open === "small"}
        onOpenChange={close}
        size="small"
        title="Small dialog"
        description="The compact, Alert-equivalent card."
        actions={[{ id: "ok", label: "OK" }]}
      />
      <Dialog
        open={open === "regular"}
        onOpenChange={close}
        size="regular"
        title="Regular dialog"
        description="The default card width."
        actions={[{ id: "ok", label: "OK" }]}
      />
      <Dialog
        open={open === "large"}
        onOpenChange={close}
        size="large"
        title="Large dialog"
        description="The widest content card."
        actions={[{ id: "ok", label: "OK" }]}
      />
    </Stack>
  )
}

const meta = {
  title: "Presentational/Dialog",
  component: DialogGallery,
} satisfies Meta<typeof DialogGallery>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
