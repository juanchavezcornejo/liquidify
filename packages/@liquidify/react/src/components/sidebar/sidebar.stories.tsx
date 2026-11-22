"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Icon } from "../../icon"
import { LIQUID_COLORS } from "../../liquid-component-props"
import { Block, Caption, Stack, StoryBlock } from "../../story-kit"
import { Button } from "../button/button"
import { TextField } from "../text-field/text-field"
import { Sidebar } from "./sidebar"

const meta = {
  title: "Controls/Sidebar",
  component: Sidebar,
  args: { "aria-label": "Documentation" },
  argTypes: { tint: { control: "select", options: LIQUID_COLORS } },
} satisfies Meta<typeof Sidebar>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => (
    <Stack>
      <StoryBlock
        title="Content"
        details="Grouped documentation navigation with independent disclosure and a solid accent selection."
      >
        <Block width="min(100%, calc(var(--lq-space-64) * 4))">
          <Sidebar {...args} defaultValue="overview">
            <Sidebar.Header>
              <TextField
                aria-label="Search documentation"
                placeholder="Search documentation"
                type="search"
                variant="rounded"
                icon={<Icon name="search" />}
                clearable
                clearLabel="Clear documentation search"
              />
            </Sidebar.Header>
            <Sidebar.Section label="Documentation">
              <Sidebar.Item value="overview" icon={<Icon name="book.closed" />}>
                Overview
              </Sidebar.Item>
              <Sidebar.Item value="installation">Installation</Sidebar.Item>
              <Sidebar.Group label="Components" icon={<Icon name="square.grid.2x2" />} defaultExpanded>
                <Sidebar.Item value="button">Button</Sidebar.Item>
                <Sidebar.Item value="text-field">TextField</Sidebar.Item>
                <Sidebar.Item value="sidebar">Sidebar</Sidebar.Item>
              </Sidebar.Group>
              <Sidebar.Group label="Foundations">
                <Sidebar.Item value="materials">Materials</Sidebar.Item>
              </Sidebar.Group>
              <Sidebar.Item value="roadmap" disabled>
                Roadmap
              </Sidebar.Item>
            </Sidebar.Section>
            <Sidebar.Footer>
              <Button variant="plain">Help and feedback</Button>
            </Sidebar.Footer>
          </Sidebar>
        </Block>
      </StoryBlock>
    </Stack>
  ),
}

function ControlledExample() {
  const [value, setValue] = useState<string | null>("all")
  const [expanded, setExpanded] = useState(true)
  return (
    <Stack>
      <Sidebar aria-label="Controlled library" value={value} onChange={setValue}>
        <Sidebar.Item value="all">All documents</Sidebar.Item>
        <Sidebar.Group label="Collections" expanded={expanded} onExpandedChange={setExpanded}>
          <Sidebar.Item value="saved">Saved documents</Sidebar.Item>
          <Sidebar.Item value="shared">Shared documents</Sidebar.Item>
        </Sidebar.Group>
      </Sidebar>
      <Caption>Selection: {value ?? "none"}</Caption>
      <Button onPress={() => setValue(null)}>Clear selection</Button>
      <Button onPress={() => setExpanded((current) => !current)}>Toggle collections</Button>
    </Stack>
  )
}

export const Controlled: Story = {
  render: () => (
    <StoryBlock title="Controlled" details="Selection and disclosure can each be owned by the application.">
      <ControlledExample />
    </StoryBlock>
  ),
}

export const RtlAndLongLabels: Story = {
  render: () => (
    <StoryBlock
      title="Layout"
      details="Logical indentation and wrapping preserve the same row anatomy in narrow layouts."
    >
      <Sidebar aria-label="RTL navigation" dir="rtl" defaultValue="long">
        <Sidebar.Section label="المكتبة">
          <Sidebar.Item value="long" icon={<Icon name="book.closed" />}>
            A long documentation title that wraps naturally when its navigation column becomes narrow
          </Sidebar.Item>
          <Sidebar.Group label="المكونات" defaultExpanded>
            <Sidebar.Item value="nested">
              Nested navigation label with additional context and a deliberately long name
            </Sidebar.Item>
          </Sidebar.Group>
          <Sidebar.Item value="external" href="#sidebar-example">
            Example destination
          </Sidebar.Item>
        </Sidebar.Section>
      </Sidebar>
    </StoryBlock>
  ),
}
