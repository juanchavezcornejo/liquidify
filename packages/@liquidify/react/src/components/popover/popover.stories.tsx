"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { Block, Grid, Row, Stack, StoryBlock } from "../../story-kit"
import { Button } from "../button/button"
import { Text } from "../text/text"
import { Popover } from "./popover"
// TEMPORARY (phase-5 staging): the serial lander merges src/styles/phase5/popover.css
// into the aggregate styles.css and removes both this import and that file. It is
// imported here so local Storybook / e2e render the Popover card geometry without
// touching the shared styles.css.
import "../../styles/phase5/popover.css"

/**
 * Popover stories — the iOS-26 `.popover` anchored, caret-bearing free-form
 * bubble. Every story/section uses SCOPED queries (a per-section container),
 * never the repeated `"Show popover"` trigger label, per spec.md.
 */

const PopoverGallery = (): React.ReactElement => (
  <Stack>
    <StoryBlock
      title="States & Content"
      details="closed (trigger only) and open (bubble + caret, free-form body) side by side."
    >
      <Row gap="var(--lq-space-16)">
        <Popover trigger={<Button variant="bordered">Show popover</Button>}>
          <Text>Free-form popover content.</Text>
        </Popover>
      </Row>
    </StoryBlock>

    <StoryBlock title="Placement" details="the bubble anchored on each placement edge of the trigger.">
      <Block pad="calc(var(--lq-space-56) * 2)">
        <Grid cols={2} gap="calc(var(--lq-space-56) * 3)">
          <Popover trigger={<Button variant="bordered">Bottom</Button>} placement="bottom">
            <Text>Bottom</Text>
          </Popover>
          <Popover trigger={<Button variant="bordered">Top</Button>} placement="top">
            <Text>Top</Text>
          </Popover>
          <Popover trigger={<Button variant="bordered">Right</Button>} placement="right">
            <Text>Right</Text>
          </Popover>
          <Popover trigger={<Button variant="bordered">Left</Button>} placement="left">
            <Text>Left</Text>
          </Popover>
        </Grid>
      </Block>
    </StoryBlock>

    <StoryBlock title="Styles" details="the bubble across the frosted (default) / regular / clear glass materials.">
      <Row gap="var(--lq-space-16)">
        <Popover trigger={<Button variant="bordered">Frosted</Button>} material="frosted">
          <Text>Frosted</Text>
        </Popover>
        <Popover trigger={<Button variant="bordered">Regular</Button>} material="regular">
          <Text>Regular</Text>
        </Popover>
        <Popover trigger={<Button variant="bordered">Clear</Button>} material="clear">
          <Text>Clear</Text>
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
