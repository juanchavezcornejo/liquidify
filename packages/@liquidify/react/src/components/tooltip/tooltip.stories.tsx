"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { Row, Stack, StoryBlock } from "../../story-kit"
import { Button } from "../button/button"
import { Tooltip } from "./tooltip"
// TEMPORARY (phase-5 staging): the serial lander merges src/styles/phase5/tooltip.css
// into the aggregate styles.css and removes both this import and that file. It is
// imported here so local Storybook / e2e render the tooltip bubble geometry without
// touching the shared styles.css.
import "../../styles/phase5/tooltip.css"

/**
 * Tooltip stories — the hover/focus-driven glass label (LQ-749, draft/design-
 * driven). Each section scopes its own triggers so e2e/story assertions can
 * disambiguate by container, not label text. No in-story provider wrappers
 * (dark scheme is the Storybook global toggle, ADR-0020).
 */

const TooltipGallery = (): React.ReactElement => (
  <Stack>
    <StoryBlock
      title="States & Content"
      details="Hidden (trigger only) and shown (label + caret) side by side. The shown example is forced open via defaultOpen for a deterministic screenshot."
    >
      <Row gap="var(--lq-space-16)">
        <div data-testid="hidden-section">
          <Tooltip trigger={<Button variant="bordered">Hover me</Button>} label="Wi-Fi settings" />
        </div>
        <div data-testid="shown-section">
          <Tooltip trigger={<Button variant="bordered">Info</Button>} label="Wi-Fi settings" defaultOpen />
        </div>
      </Row>
    </StoryBlock>

    <StoryBlock
      title="Placement"
      details="The label anchored on each trigger edge — top (default), bottom, left, right — caret tracking the anchor."
    >
      <Row gap="var(--lq-space-48)">
        <div data-testid="placement-top">
          <Tooltip
            trigger={<Button variant="bordered">Top</Button>}
            label="Top placement"
            defaultOpen
            placement="top"
          />
        </div>
        <div data-testid="placement-bottom">
          <Tooltip
            trigger={<Button variant="bordered">Bottom</Button>}
            label="Bottom placement"
            defaultOpen
            placement="bottom"
          />
        </div>
        <div data-testid="placement-left">
          <Tooltip
            trigger={<Button variant="bordered">Left</Button>}
            label="Left placement"
            defaultOpen
            placement="left"
          />
        </div>
        <div data-testid="placement-right">
          <Tooltip
            trigger={<Button variant="bordered">Right</Button>}
            label="Right placement"
            defaultOpen
            placement="right"
          />
        </div>
      </Row>
    </StoryBlock>
  </Stack>
)

const meta: Meta<typeof TooltipGallery> = {
  title: "Presentational/Tooltip",
  component: TooltipGallery,
}
export default meta

type Story = StoryObj<typeof TooltipGallery>

export const Default: Story = {
  render: () => <TooltipGallery />,
}
