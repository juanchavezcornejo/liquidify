"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Block, Caption, Row, Stack, StoryBlock } from "../../story-kit"
import { PageControl } from "./page-control"

const meta = {
  title: "Controls/PageControl",
  component: PageControl,
  args: {
    getPageLabel: (index: number, count: number) => `Page ${index + 1} of ${count}`,
    "aria-label": "Pages",
    count: 3,
  },
  argTypes: {
    count: { control: "number" },
    value: { control: "number" },
    defaultValue: { control: "number" },
    disabled: { control: "boolean" },
    size: { control: "inline-radio", options: ["regular", "large"] },
    indexDisplay: { control: "select", options: ["always", "automatic", "never"] },
    backgroundDisplay: { control: "select", options: ["always", "interacting", "automatic", "never"] },
    getPageLabel: { control: false },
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
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        aria-label="Controlled pages"
        count={4}
        value={page}
        onChange={setPage}
      />
      <Caption>page {page + 1} of 4</Caption>
    </Stack>
  )
}

const WindowedPageControl = () => {
  const [page, setPage] = useState(19)
  return (
    <Stack>
      <StoryBlock
        title="Controlled"
        details="A compact window follows the selected page. Arrow keys visit every page; Home and End reach the endpoints."
      >
        <Block>
          <Stack align="center" gap="var(--lq-space-8)">
            <PageControl
              getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
              aria-label="Forty pages"
              count={40}
              value={page}
              onChange={setPage}
              backgroundDisplay="always"
            />
            <Caption>Page {page + 1} of 40</Caption>
          </Stack>
        </Block>
      </StoryBlock>
      <StoryBlock
        title="Styles"
        details="Page names can use the language and number formatting of the surrounding content."
      >
        <Block>
          <div lang="es">
            <PageControl
              aria-label="Páginas"
              count={40}
              value={page}
              onChange={setPage}
              getPageLabel={(index, count) => `Página ${index + 1} de ${count}`}
            />
          </div>
        </Block>
      </StoryBlock>
    </Stack>
  )
}

export const Windowed: Story = { render: () => <WindowedPageControl /> }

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
            <PageControl
              getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
              aria-label="Plain dots"
              count={3}
              defaultValue={1}
            />
            <Caption>plain dots</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <PageControl
              getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
              aria-label="Dots with backing"
              count={3}
              defaultValue={1}
              backgroundDisplay="always"
            />
            <Caption>dots with backing</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            {/* The plate is scrub-gated: press AND drag across the row to reveal
                it — a plain dot tap deliberately leaves it hidden. */}
            <PageControl
              getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
              aria-label="Interactive backing"
              count={4}
              defaultValue={1}
              backgroundDisplay="interacting"
            />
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
            <PageControl
              getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
              aria-label="Regular dots"
              count={4}
              defaultValue={1}
            />
            <Caption>regular</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <PageControl
              getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
              aria-label="Large dots"
              count={4}
              defaultValue={1}
              size="large"
            />
            <Caption>large</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <PageControl
              getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
              aria-label="Regular dots with backing"
              count={4}
              defaultValue={1}
              backgroundDisplay="always"
            />
            <Caption>regular · backing</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <PageControl
              getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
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
            <PageControl
              getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
              aria-label="Rest"
              count={4}
              defaultValue={0}
            />
            <Caption>rest</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <PageControl
              getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
              aria-label="Disabled"
              count={4}
              defaultValue={1}
              disabled
            />
            <Caption>disabled</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <PageControl
              getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
              aria-label="Single page"
              count={1}
            />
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
