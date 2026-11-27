"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Block, Stack, StoryBlock } from "../../story-kit"
import { LabeledContent } from "../labeled-content/labeled-content"
import { Text } from "../text/text"
import { Toggle } from "../toggle/toggle"
import { DisclosureGroup } from "./disclosure-group"

/**
 * DisclosureGroup gallery — the catalog page across its content states and
 * its opt-in glass container variant. No in-story `<Theme>` wrapper — the
 * dark scheme is the Storybook global toggle (ADR-0020) — and no story
 * styling beyond the sanctioned `story-kit` primitives.
 */
const meta = {
  title: "Controls/DisclosureGroup",
  component: DisclosureGroup,
  args: { label: "Advanced options", children: "Content" },
  argTypes: {
    label: { control: "text" },
    disabled: { control: "boolean" },
    variant: { control: "select", options: ["plain", "translucent"] },
  },
} satisfies Meta<typeof DisclosureGroup>

export default meta

type Story = StoryObj<typeof meta>

// A controlled top-level example — the "Advanced options" section verbatim
// from the demo. Owns its own `expanded` state so the story is round-trip
// controlled rather than uncontrolled.
const AdvancedOptions = () => {
  const [expanded, setExpanded] = useState(true)
  return (
    <DisclosureGroup label="Advanced options" expanded={expanded} onExpandedChange={setExpanded}>
      <Stack gap="var(--lq-space-12)">
        <LabeledContent label="Reduce Motion" align="center">
          <Toggle aria-label="Reduce Motion" defaultChecked />
        </LabeledContent>
        <LabeledContent label="High Contrast" align="center">
          <Toggle aria-label="High Contrast" />
        </LabeledContent>
      </Stack>
    </DisclosureGroup>
  )
}

export const Default: Story = {
  render: () => (
    // No wrapper styling: the page renders DisclosureGroup rows 1:1 — glass
    // (when present) comes only from the component's own translucent variant.
    <Stack>
      <StoryBlock
        title="States & Content"
        details="The demo's Basic section verbatim: 'Advanced options' — controlled (expanded/onExpandedChange), default expanded, revealing a pair of LabeledContent toggle rows; 'Collapsed by default' — uncontrolled (defaultExpanded), default collapsed, revealing a secondary Text."
      >
        <Block>
          <Stack gap="var(--lq-space-24)">
            <AdvancedOptions />
            <DisclosureGroup label="Collapsed by default">
              <Text variant="body" color="secondary">
                Hidden until opened.
              </Text>
            </DisclosureGroup>
            <DisclosureGroup label="Disabled" disabled defaultExpanded>
              <Text variant="body" color="secondary">
                Not interactive.
              </Text>
            </DisclosureGroup>
          </Stack>
        </Block>
      </StoryBlock>

      <StoryBlock
        title="Translucent"
        details="The demo's Nested on glass section: a variant=translucent top-level group on a frosted glass panel."
      >
        <Block>
          <DisclosureGroup label="Nested on glass" variant="translucent" defaultExpanded>
            <Text variant="body" color="secondary">
              This group's own root is the glass surface.
            </Text>
          </DisclosureGroup>
        </Block>
      </StoryBlock>

      <StoryBlock
        title="Content"
        details="The nested-disclosure depth: Network -> Wi-Fi / Cellular, two levels deep, each revealing a LabeledContent row (SSID -> Liquid-5G, Carrier -> Glass Mobile)."
      >
        <Block>
          <DisclosureGroup label="Network" defaultExpanded>
            <Stack gap="var(--lq-space-12)">
              <DisclosureGroup label="Wi-Fi">
                <LabeledContent label="SSID" value="Liquid-5G" />
              </DisclosureGroup>
              <DisclosureGroup label="Cellular">
                <LabeledContent label="Carrier" value="Glass Mobile" />
              </DisclosureGroup>
            </Stack>
          </DisclosureGroup>
        </Block>
      </StoryBlock>
    </Stack>
  ),
}

/** Local direction is semantic fixture state, not a separate component API. */
export const Directionality: Story = {
  render: () => (
    <Stack>
      <div dir="ltr">
        <DisclosureGroup label="Outer LTR" defaultExpanded>
          <DisclosureGroup label="Nested LTR">LTR content</DisclosureGroup>
        </DisclosureGroup>
      </div>
      <div dir="rtl">
        <DisclosureGroup label="Outer RTL" defaultExpanded>
          <DisclosureGroup label="Nested RTL">RTL content</DisclosureGroup>
          <DisclosureGroup label="Nested expanded RTL" defaultExpanded>
            Expanded content
          </DisclosureGroup>
          <div dir="ltr">
            <DisclosureGroup label="Local LTR">Local content</DisclosureGroup>
          </div>
          <DisclosureGroup label="Null default RTL" icon={null}>
            Null fallback
          </DisclosureGroup>
          <DisclosureGroup label="Custom RTL" icon={<span>→</span>}>
            Custom content
          </DisclosureGroup>
          <DisclosureGroup label="Empty custom RTL" icon={false}>
            Empty icon content
          </DisclosureGroup>
        </DisclosureGroup>
      </div>
    </Stack>
  ),
}
