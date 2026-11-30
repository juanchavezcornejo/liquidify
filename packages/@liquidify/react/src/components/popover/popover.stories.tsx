"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Block, Caption, Grid, Row, Stack, StoryBlock } from "../../story-kit"
import { Button } from "../button/button"
import { Text } from "../text/text"
import { TextField } from "../text-field/text-field"
import { Popover } from "./popover"

/**
 * Popover stories — the iOS-26 `.popover` anchored free-form
 * bubble. Every story/section uses SCOPED queries (a per-section container),
 * never the repeated `"Show popover"` trigger label, per spec.md.
 */

// A controlled, live example — owns its own open state so `open` +
// `onOpenChange` drive presentation from a real gesture, not the popover's
// own internal defaultOpen state.
const LivePopover = (): React.ReactElement => {
  const [open, setOpen] = useState(false)
  return (
    <Stack gap="var(--lq-space-8)" align="center">
      <Popover
        aria-label="Popover"
        trigger={
          <Button aria-label="Controlled popover" variant="bordered">
            Controlled popover
          </Button>
        }
        open={open}
        onOpenChange={setOpen}
      >
        <Text>Controlled content.</Text>
      </Popover>
      <Caption>{open ? "open" : "closed"}</Caption>
    </Stack>
  )
}

const EditableDraftPopover = (): React.ReactElement => {
  const [open, setOpen] = useState(false)
  const [saved, setSaved] = useState("Project notes")
  const [draft, setDraft] = useState(saved)
  return (
    <StoryBlock
      title="Controlled"
      details="Keep draft state above Popover: outside clicks, focus loss and Escape close it without discarding work. Save commits; Cancel restores the saved title."
    >
      <Stack>
        <Button aria-label="Continue outside editor">Continue outside editor</Button>
        <Popover
          trigger={<Button aria-label="Edit title">Edit title</Button>}
          open={open}
          onOpenChange={setOpen}
          aria-label="Edit document title"
        >
          <Stack>
            <TextField aria-label="Document title" value={draft} onChange={setDraft} />
            <Row>
              <Button
                aria-label="Save title"
                onClick={() => {
                  setSaved(draft)
                  setOpen(false)
                }}
              >
                Save title
              </Button>
              <Button
                aria-label="Cancel editing"
                onClick={() => {
                  setDraft(saved)
                  setOpen(false)
                }}
              >
                Cancel editing
              </Button>
            </Row>
          </Stack>
        </Popover>
        <Caption>Saved title: {saved}</Caption>
      </Stack>
    </StoryBlock>
  )
}

const PopoverGallery = (): React.ReactElement => (
  <Stack>
    <StoryBlock
      title="States & Content"
      details="closed (trigger only) and open (bubble, free-form body) side by side."
    >
      <Row gap="var(--lq-space-16)">
        <Popover
          aria-label="Popover"
          trigger={
            <Button aria-label="Show popover" variant="bordered">
              Show popover
            </Button>
          }
        >
          <Text>Free-form popover content.</Text>
        </Popover>
      </Row>
    </StoryBlock>

    <StoryBlock title="Placement" details="the bubble anchored on each placement edge of the trigger.">
      <Block pad="calc(var(--lq-space-56) * 2)">
        <Grid cols={2} gap="calc(var(--lq-space-56) * 3)">
          <Popover
            aria-label="Popover"
            trigger={
              <Button aria-label="Bottom" variant="bordered">
                Bottom
              </Button>
            }
            placement="bottom"
          >
            <Text>Bottom</Text>
          </Popover>
          <Popover
            aria-label="Popover"
            trigger={
              <Button aria-label="Top" variant="bordered">
                Top
              </Button>
            }
            placement="top"
          >
            <Text>Top</Text>
          </Popover>
          <Popover
            aria-label="Popover"
            trigger={
              <Button aria-label="Right" variant="bordered">
                Right
              </Button>
            }
            placement="right"
          >
            <Text>Right</Text>
          </Popover>
          <Popover
            aria-label="Popover"
            trigger={
              <Button aria-label="Left" variant="bordered">
                Left
              </Button>
            }
            placement="left"
          >
            <Text>Left</Text>
          </Popover>
        </Grid>
      </Block>
    </StoryBlock>

    <StoryBlock title="Styles" details="the bubble across the frosted (default) / regular / clear glass materials.">
      <Row gap="var(--lq-space-16)">
        <Popover
          aria-label="Popover"
          trigger={
            <Button aria-label="Frosted" variant="bordered">
              Frosted
            </Button>
          }
          material="frosted"
        >
          <Text>Frosted</Text>
        </Popover>
        <Popover
          aria-label="Popover"
          trigger={
            <Button aria-label="Regular" variant="bordered">
              Regular
            </Button>
          }
          material="regular"
        >
          <Text>Regular</Text>
        </Popover>
        <Popover
          aria-label="Popover"
          trigger={
            <Button aria-label="Clear" variant="bordered">
              Clear
            </Button>
          }
          material="clear"
        >
          <Text>Clear</Text>
        </Popover>
      </Row>
    </StoryBlock>

    <StoryBlock
      title="Controlled"
      details="A live, controlled bubble — open + onOpenChange round-trip through parent state; the caption mirrors the presentation state."
    >
      <LivePopover />
    </StoryBlock>

    <StoryBlock title="Disabled" details="A disabled trigger — the bubble can never be presented.">
      <Row gap="var(--lq-space-16)">
        <Popover
          aria-label="Popover"
          trigger={
            <Button aria-label="Show popover" variant="bordered" disabled>
              Show popover
            </Button>
          }
        >
          <Text>Free-form popover content.</Text>
        </Popover>
      </Row>
    </StoryBlock>
  </Stack>
)

const meta = {
  title: "Presentational/Popover",
  component: PopoverGallery,
} satisfies Meta<typeof PopoverGallery>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const EditableDraft: Story = { render: () => <EditableDraftPopover /> }
