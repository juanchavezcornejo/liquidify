"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { Caption, Row, Stack, StoryBlock } from "../../story-kit"
// TEMPORARY (phase-5 staging): the serial lander merges this into styles.css and
// removes both the file and this import. See src/styles/phase5/page-control.css.
import "../../styles/phase5/page-control.css"
import { PageControl } from "./page-control"

const meta = {
  title: "Controls/PageControl",
  component: PageControl,
  args: { "aria-label": "Pages", count: 3 },
  argTypes: {
    count: { control: "number" },
    value: { control: "number" },
    defaultValue: { control: "number" },
    disabled: { control: "boolean" },
    indexDisplay: { control: "select", options: ["always", "automatic", "never"] },
    backgroundDisplay: { control: "select", options: ["always", "interacting", "automatic", "never"] },
  },
} satisfies Meta<typeof PageControl>

export default meta

type Story = StoryObj<typeof meta>

// Minimal placeholder page — the scaffold stage only needs the two sanctioned
// StorySections (Styles / States) to exist by name; the full presentation
// matrix (indexDisplay x backgroundDisplay x count) is filled in at /implement.
export const Default: Story = {
  render: () => (
    <Stack>
      <StoryBlock
        title="Styles"
        details="The indexDisplay x backgroundDisplay presentation matrix — dots-with-backing, plain dots, interactive backing."
      >
        <Row gap="var(--lq-space-16)">
          <Stack gap="var(--lq-space-8)" align="center">
            <PageControl aria-label="Plain dots" count={3} defaultValue={1} />
            <Caption>plain dots</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <PageControl aria-label="Dots with backing" count={3} defaultValue={1} backgroundDisplay="always" />
            <Caption>dots with backing</Caption>
          </Stack>
        </Row>
      </StoryBlock>

      <StoryBlock title="States" details="Rest, focused, disabled, and the single-page/hidden automatic case.">
        <Row gap="var(--lq-space-16)">
          <Stack gap="var(--lq-space-8)" align="center">
            <PageControl aria-label="Rest" count={4} defaultValue={0} />
            <Caption>rest</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <PageControl aria-label="Disabled" count={4} defaultValue={1} disabled />
            <Caption>disabled</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <PageControl aria-label="Single page" count={1} />
            <Caption>single page (hidden)</Caption>
          </Stack>
        </Row>
      </StoryBlock>
    </Stack>
  ),
}
