"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Caption, Row, Stack, StoryBlock } from "../../story-kit"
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
    size: { control: "inline-radio", options: ["regular", "large"] },
    indexDisplay: { control: "select", options: ["always", "automatic", "never"] },
    backgroundDisplay: { control: "select", options: ["always", "interacting", "automatic", "never"] },
  },
} satisfies Meta<typeof PageControl>

export default meta

type Story = StoryObj<typeof meta>

// A controlled, live example — owns its own page-index state so `value` +
// `onChange` drive the dot row from a real drag/tap gesture, not a fixed
// defaultValue snapshot.
const LivePageControl = () => {
  const [page, setPage] = useState(0)
  return (
    <Stack gap="var(--lq-space-8)" align="center">
      <PageControl aria-label="Controlled pages" count={4} value={page} onChange={setPage} />
      <Caption>page {page + 1} of 4</Caption>
    </Stack>
  )
}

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
          <Stack gap="var(--lq-space-8)" align="center">
            {/* The plate is scrub-gated: press AND drag across the row to reveal
                it — a plain dot tap deliberately leaves it hidden. */}
            <PageControl aria-label="Interactive backing" count={4} defaultValue={1} backgroundDisplay="interacting" />
            <Caption>interactive backing</Caption>
          </Stack>
        </Row>
      </StoryBlock>

      <StoryBlock
        title="Sizes"
        details="The regular · large geometry axis — plain dots and dots-with-backing at each step."
      >
        <Row gap="var(--lq-space-16)">
          <Stack gap="var(--lq-space-8)" align="center">
            <PageControl aria-label="Regular dots" count={4} defaultValue={1} />
            <Caption>regular</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <PageControl aria-label="Large dots" count={4} defaultValue={1} size="large" />
            <Caption>large</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <PageControl aria-label="Regular dots with backing" count={4} defaultValue={1} backgroundDisplay="always" />
            <Caption>regular · backing</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <PageControl
              aria-label="Large dots with backing"
              count={4}
              defaultValue={1}
              size="large"
              backgroundDisplay="always"
            />
            <Caption>large · backing</Caption>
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

      <StoryBlock
        title="Controlled"
        details="A live, controlled dot row — value + onChange round-trip through parent state; the caption mirrors the committed page index."
      >
        <LivePageControl />
      </StoryBlock>
    </Stack>
  ),
}
