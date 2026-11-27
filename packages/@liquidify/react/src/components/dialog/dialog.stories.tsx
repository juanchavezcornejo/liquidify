"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Row, Stack, StoryBlock } from "../../story-kit"
import { Button } from "../button/button"
import { TextField } from "../text-field/text-field"
import { Dialog } from "./dialog"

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
          <Button aria-label="Destructive + Cancel" variant="bordered" onClick={() => setOpen("destructive")}>
            Destructive + Cancel
          </Button>
          <Button aria-label="Disabled action" variant="bordered" onClick={() => setOpen("disabled")}>
            Disabled action
          </Button>
        </Row>
      </StoryBlock>

      <StoryBlock
        title="Styles"
        details="Content-driven shapes: single-button, title-only, three-button stack, and the accessory-well case."
      >
        <Row gap="var(--lq-space-12)">
          <Button aria-label="Single button" variant="bordered" onClick={() => setOpen("single")}>
            Single button
          </Button>
          <Button aria-label="Title only" variant="bordered" onClick={() => setOpen("titleOnly")}>
            Title only
          </Button>
          <Button aria-label="Three buttons" variant="bordered" onClick={() => setOpen("three")}>
            Three buttons
          </Button>
          <Button aria-label="With text field" variant="bordered" onClick={() => setOpen("accessory")}>
            With text field
          </Button>
        </Row>
      </StoryBlock>

      <StoryBlock title="Sizes" details="The size axis — small · regular · large.">
        <Row gap="var(--lq-space-12)">
          <Button aria-label="Small" variant="bordered" onClick={() => setOpen("small")}>
            Small
          </Button>
          <Button aria-label="Regular" variant="bordered" onClick={() => setOpen("regular")}>
            Regular
          </Button>
          <Button aria-label="Large" variant="bordered" onClick={() => setOpen("large")}>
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

/** Directionality fixture: local reading direction must survive the body portal. */
const DialogDirectionality = (): React.ReactElement => {
  const [direction, setDirection] = useState<"ltr" | "rtl">("rtl")
  const [content, setContent] = useState<"body" | "title-only" | null>(null)
  const [draft, setDraft] = useState("Untitled project")
  return (
    <Stack>
      <StoryBlock
        title="States & Content"
        details="Local reading direction, title-only centering, and live direction changes."
      >
        <Row>
          {(["ltr", "rtl"] as const).flatMap((dir) =>
            (["body", "title-only"] as const).map((kind) => (
              <Button
                key={`${dir}-${kind}`}
                aria-label={`Open ${dir} ${kind}`}
                variant="bordered"
                onClick={() => {
                  setDirection(dir)
                  setContent(kind)
                }}
              >
                Open {dir} {kind}
              </Button>
            )),
          )}
        </Row>
        <section dir="ltr" data-testid="dialog-outer-direction">
          <div dir={direction} data-testid="dialog-local-direction">
            <Dialog
              title={direction === "rtl" ? "تحرير المشروع" : "Edit project"}
              description={
                content === "body"
                  ? direction === "rtl"
                    ? "راجع تفاصيل المشروع."
                    : "Review project details."
                  : undefined
              }
              open={content !== null}
              onOpenChange={(next) => {
                if (!next) setContent(null)
              }}
              actions={[
                {
                  id: "direction",
                  label: "Switch direction",
                  onClick: (event) => {
                    event.preventDefault()
                    setDirection((dir) => (dir === "rtl" ? "ltr" : "rtl"))
                  },
                },
                { id: "close", label: "Close dialog", role: "cancel" },
              ]}
            >
              {content === "body" ? <TextField aria-label="Draft name" value={draft} onChange={setDraft} /> : undefined}
            </Dialog>
          </div>
        </section>
      </StoryBlock>
    </Stack>
  )
}

export const Directionality: Story = { render: () => <DialogDirectionality /> }
