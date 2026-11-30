"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Stack, StoryBlock } from "../../story-kit"
import { Button } from "../button/button"
import { Text } from "../text/text"
import { TextField } from "../text-field/text-field"
import { Sheet, type SheetDetent } from "./sheet"

/**
 * Sheet stories — the iOS-26 modal sheet (LQ-721).
 *
 * Mirrors the demo-app "Triggers" list: `.sheet` with detents, drag indicator,
 * and presentation customizations. Each trigger opens one sheet variant. No
 * in-story provider wrappers — the dark scheme is the Storybook global toggle
 * (ADR-0020).
 */
const SheetGallery = (): React.ReactElement => {
  const [open, setOpen] = useState<string | null>(null)
  const close = (): void => setOpen(null)

  return (
    <Stack>
      <StoryBlock title="Layout" details=".sheet with detents, drag indicator and presentation customizations.">
        <Stack gap="var(--lq-space-12)">
          <Button aria-label="Medium / Large detents" variant="bordered" onClick={() => setOpen("detents")}>
            Medium / Large detents
          </Button>
          <Button aria-label="Fraction + corner radius" variant="bordered" onClick={() => setOpen("fraction")}>
            Fraction + corner radius
          </Button>
          <Button aria-label="Plain full sheet" variant="bordered" onClick={() => setOpen("full")}>
            Plain full sheet
          </Button>
          <Button aria-label="Detents, hidden indicator" variant="bordered" onClick={() => setOpen("hidden")}>
            Detents, hidden indicator
          </Button>
        </Stack>
      </StoryBlock>

      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        open={open === "detents"}
        onOpenChange={close}
        detents={["medium", "large"]}
        aria-label="Medium / Large detents"
      >
        <Text variant="title3" weight="bold" color="primary">
          Medium / Large detents
        </Text>
        <Text variant="body" color="secondary">
          Opens at the first detent (medium). Named detents map to a viewport-height stop.
        </Text>
      </Sheet>
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        open={open === "fraction"}
        onOpenChange={close}
        detents={[{ fraction: 0.6 }]}
        cornerRadius="10"
        aria-label="Fraction + corner radius"
      >
        <Text variant="title3" weight="bold" color="primary">
          Fraction + corner radius
        </Text>
        <Text variant="body" color="secondary">
          A fractional detent (0.6 of the viewport) with a tighter top corner radius.
        </Text>
      </Sheet>
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        open={open === "full"}
        onOpenChange={close}
        detents={["full"]}
        aria-label="Plain full sheet"
      >
        <Text variant="title3" weight="bold" color="primary">
          Plain full sheet
        </Text>
        <Text variant="body" color="secondary">
          A full-height sheet covering the whole viewport.
        </Text>
      </Sheet>
      <Sheet
        resizeLabel={"Resize sheet"}
        getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
        open={open === "hidden"}
        onOpenChange={close}
        detents={["medium", "large"]}
        dragIndicator="hidden"
        aria-label="Detents, hidden indicator"
      >
        <Text variant="title3" weight="bold" color="primary">
          Detents, hidden indicator
        </Text>
        <Text variant="body" color="secondary">
          Detents with the drag indicator (grabber) hidden.
        </Text>
      </Sheet>
    </Stack>
  )
}

const meta = {
  title: "Presentational/Sheet",
  component: SheetGallery,
} satisfies Meta<typeof SheetGallery>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** A tall, interactive body for checking native scrolling beside the drag area. */
export const ScrollableContent: Story = {
  render: () => (
    <Sheet
      resizeLabel={"Resize sheet"}
      getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
      aria-label="Scrollable details"
      height="content"
      defaultOpen
    >
      Scrollable details
      <TextField aria-label="Name" placeholder="Enter a name" />
      {Array.from({ length: 30 }, (_, index) => `Detail ${index + 1}`).map((detail) => (
        <Text key={detail}>{detail}: Scroll the content without moving the sheet.</Text>
      ))}
    </Sheet>
  ),
}

const MutableSheetTask = (): React.ReactElement => {
  const [detents, setDetents] = useState<readonly SheetDetent[]>(["medium", "large"])
  const [height, setHeight] = useState<"content" | "detents">("detents")
  const [open, setOpen] = useState(true)
  return (
    <Sheet
      getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
      aria-label="Resizable task"
      resizeLabel="Change sheet height"
      open={open}
      onOpenChange={setOpen}
      detents={detents}
      height={height}
    >
      <Text as="h2" variant="title3">
        Resizable task
      </Text>
      <TextField aria-label="Draft" defaultValue="Keep this draft" />
      <Button aria-label="Use thirty percent" onClick={() => setDetents([{ fraction: 0.3 }])}>
        Use thirty percent
      </Button>
      <Button aria-label="Reverse detents" onClick={() => setDetents(["large", "medium"])}>
        Reverse detents
      </Button>
      <Button aria-label="Fit content" onClick={() => setHeight("content")}>
        Fit content
      </Button>
      <Button aria-label="Close task" onClick={() => setOpen(false)}>
        Close task
      </Button>
    </Sheet>
  )
}

/** Live stop changes keep the selected allowed height and preserve caller content. */
export const MutableDetents: Story = { render: () => <MutableSheetTask /> }

/** Long content must scroll within a fixed detent, including to the final action. */
export const TallDetents: Story = {
  render: () => (
    <Sheet
      resizeLabel={"Resize sheet"}
      getResizeValueText={(vh) => `${Math.round(vh * 100) / 100}%`}
      aria-label="Tall task"
      detents={["medium", "large"]}
      defaultOpen
    >
      <Text as="h2" variant="title3">
        Tall task
      </Text>
      {Array.from({ length: 30 }, (_, index) => `Detail ${index + 1}`).map((detail) => (
        <Text key={detail}>{detail}: Scroll the body without resizing the sheet.</Text>
      ))}
      <Button aria-label="Finish task">Finish task</Button>
    </Sheet>
  ),
}
