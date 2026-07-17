"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { Icon } from "../../icon"
import { LIQUID_COLORS } from "../../liquid-component-props"
import { Caption, Row, Stack, StoryBlock } from "../../story-kit"
// TEMPORARY (Phase-5 staging): the Tabs CSS lives in the staging file
// `src/styles/phase5/tabs.css` (outside the forbidden shared `styles.css`
// aggregate and the GENERATED `styles/components/` dir). Importing it here lets
// Storybook + the e2e harness render the real surface without touching a shared
// file. The serial lander merges the staging rules into `styles.css` and
// removes both the file AND this import.
import "../../styles/phase5/tabs.css"
import { type TabItem, Tabs } from "./tabs"

const meta = {
  title: "Controls/Tabs",
  component: Tabs,
  args: { "aria-label": "Main", items: [] },
  argTypes: {
    disabled: { control: "boolean" },
    tint: { control: "select", options: LIQUID_COLORS },
  },
} satisfies Meta<typeof Tabs>

export default meta

type Story = StoryObj<typeof meta>

const BASIC_ITEMS: TabItem[] = [
  { value: "watch-now", label: "Watch Now", content: "Watch Now panel" },
  { value: "library", label: "Library", content: "Library panel" },
  { value: "search", label: "Search", content: "Search panel" },
]

const BADGED_ITEMS: TabItem[] = [
  { value: "watch-now", label: "Watch Now", badge: 8, content: "Watch Now panel" },
  { value: "library", label: "Library", content: "Library panel" },
  { value: "search", label: "Search", badge: "!", content: "Search panel" },
]

// Icon-bearing tabs (the SwiftUI `.tabItem { Label(_, systemImage:) }` shape) so
// the badge's pinned-to-icon geometry from the brief is exercised — the red
// circle/capsule sits over the icon's top-right, not inline after a bare label.
const ICON_ITEMS: TabItem[] = [
  { value: "watch-now", label: "Watch Now", icon: <Icon name="image" />, content: "Watch Now panel" },
  { value: "library", label: "Library", icon: <Icon name="bookmark" />, badge: 8, content: "Library panel" },
  { value: "search", label: "Search", icon: <Icon name="search" />, badge: "!", content: "Search panel" },
]

const DISABLED_ITEMS: TabItem[] = [
  { value: "watch-now", label: "Watch Now", content: "Watch Now panel" },
  { value: "library", label: "Library", disabled: true, content: "Library panel" },
  { value: "search", label: "Search", content: "Search panel" },
]

export const Default: Story = {
  render: () => (
    // No wrapper styling: the page renders Tabs 1:1 with the engine; layout
    // and prose come only from the sanctioned story-kit primitives (ADR-0020).
    <Stack>
      <StoryBlock
        title="States & Content"
        details="A three-tab bar (first selected) at rest, alongside the whole-control disabled state, plus a per-item disabled tab."
      >
        <Row gap="var(--lq-space-24)" align="start">
          <Stack gap="var(--lq-space-8)">
            <Tabs aria-label="Main" items={BASIC_ITEMS} />
            <Caption>rest</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)">
            <Tabs aria-label="Main disabled" items={BASIC_ITEMS} disabled />
            <Caption>disabled</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)">
            <Tabs aria-label="Main item-disabled" items={DISABLED_ITEMS} />
            <Caption>per-item disabled</Caption>
          </Stack>
        </Row>
      </StoryBlock>

      <StoryBlock
        title="Styles"
        details="Basic tabs (no badges) and with-badges (numeric 8 + string !) — the two structural sections from the demo."
      >
        <Row gap="var(--lq-space-24)" align="start">
          <Stack gap="var(--lq-space-8)">
            <Tabs aria-label="Basic tabs" items={BASIC_ITEMS} />
            <Caption>basic tabs</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)">
            <Tabs aria-label="With badges" items={BADGED_ITEMS} />
            <Caption>with badges</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)">
            <Tabs aria-label="With icons and badges" items={ICON_ITEMS} />
            <Caption>icons + pinned badge</Caption>
          </Stack>
        </Row>
      </StoryBlock>

      <StoryBlock
        title="Tint palette"
        details="The selected chip/label accent across the LiquidColor tints (default blue)."
      >
        <Row gap="var(--lq-space-12)" justify="center">
          {LIQUID_COLORS.map((tint) => (
            <Stack key={tint} gap="var(--lq-space-8)" align="center">
              <Tabs aria-label={`${tint} tabs`} items={BASIC_ITEMS} tint={tint} />
              <Caption>{tint}</Caption>
            </Stack>
          ))}
        </Row>
      </StoryBlock>
    </Stack>
  ),
}
