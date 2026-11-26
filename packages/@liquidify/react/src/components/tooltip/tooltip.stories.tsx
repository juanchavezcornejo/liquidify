"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Caption, Row, Stack, StoryBlock } from "../../story-kit"
import { Button } from "../button/button"
import { Tooltip } from "./tooltip"

/**
 * Tooltip stories — the hover/focus-driven glass label (LQ-749, draft/design-
 * driven). Each section scopes its own triggers so e2e/story assertions can
 * disambiguate by container, not label text. No in-story provider wrappers
 * (dark scheme is the Storybook global toggle, ADR-0020).
 */

// A controlled, live example — owns its own open state so `open` +
// `onOpenChange` drive presentation from parent state, not the tooltip's own
// internal defaultOpen state.
const LiveTooltip = (): React.ReactElement => {
  const [open, setOpen] = useState(false)
  return (
    <Stack gap="var(--lq-space-8)" align="center">
      <Tooltip
        trigger={
          <Button aria-label="Controlled" variant="bordered">
            Controlled
          </Button>
        }
        label="Controlled label"
        open={open}
        onOpenChange={setOpen}
      />
      <Caption>{open ? "shown" : "hidden"}</Caption>
    </Stack>
  )
}

const TooltipGallery = (): React.ReactElement => (
  <Stack>
    <StoryBlock
      title="States & Content"
      details="Hidden (trigger only) and shown (label) side by side. The shown example is forced open via defaultOpen for a deterministic screenshot."
    >
      <Row gap="var(--lq-space-16)">
        <div data-testid="hidden-section">
          <Tooltip
            trigger={
              <Button aria-label="Hover me" variant="bordered">
                Hover me
              </Button>
            }
            label="Wi-Fi settings"
          />
        </div>
        <div data-testid="shown-section">
          <Tooltip
            trigger={
              <Button aria-label="Info" variant="bordered">
                Info
              </Button>
            }
            label="Wi-Fi settings"
            defaultOpen
          />
        </div>
      </Row>
    </StoryBlock>

    <StoryBlock
      title="Placement"
      details="The label anchored on each trigger edge — top (default), bottom, left, right."
    >
      <Row gap="var(--lq-space-48)">
        <div data-testid="placement-top">
          <Tooltip
            trigger={
              <Button aria-label="Top" variant="bordered">
                Top
              </Button>
            }
            label="Top placement"
            defaultOpen
            placement="top"
          />
        </div>
        <div data-testid="placement-bottom">
          <Tooltip
            trigger={
              <Button aria-label="Bottom" variant="bordered">
                Bottom
              </Button>
            }
            label="Bottom placement"
            defaultOpen
            placement="bottom"
          />
        </div>
        <div data-testid="placement-left">
          <Tooltip
            trigger={
              <Button aria-label="Left" variant="bordered">
                Left
              </Button>
            }
            label="Left placement"
            defaultOpen
            placement="left"
          />
        </div>
        <div data-testid="placement-right">
          <Tooltip
            trigger={
              <Button aria-label="Right" variant="bordered">
                Right
              </Button>
            }
            label="Right placement"
            defaultOpen
            placement="right"
          />
        </div>
      </Row>
    </StoryBlock>

    <StoryBlock
      title="Controlled"
      details="A live, controlled label — open + onOpenChange round-trip through parent state; the caption mirrors the presentation state."
    >
      <LiveTooltip />
    </StoryBlock>

    <StoryBlock title="Disabled" details="A disabled trigger — the label can never be shown.">
      <Row gap="var(--lq-space-16)">
        <div data-testid="disabled-section">
          <Tooltip
            trigger={
              <Button aria-label="Hover me" variant="bordered" disabled>
                Hover me
              </Button>
            }
            label="Wi-Fi settings"
          />
        </div>
      </Row>
    </StoryBlock>
  </Stack>
)

const meta = {
  title: "Presentational/Tooltip",
  component: TooltipGallery,
} satisfies Meta<typeof TooltipGallery>

export default meta

type Story = StoryObj<typeof TooltipGallery>

export const Default: Story = {
  render: () => <TooltipGallery />,
}
