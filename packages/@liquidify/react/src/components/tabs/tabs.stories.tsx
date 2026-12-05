"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Icon } from "../../icon"
import { LIQUID_COLORS } from "../../liquid-component-props"
import { Caption, Row, Stack, StoryBlock } from "../../story-kit"
import { Tabs } from "./tabs"

const meta = {
  title: "Controls/Tabs",
  component: Tabs,
  args: { "aria-label": "Main", children: null },
  argTypes: {
    disabled: { control: "boolean" },
    tint: { control: "select", options: LIQUID_COLORS },
    contentPlacement: { control: "inline-radio", options: ["top", "bottom"] },
  },
} satisfies Meta<typeof Tabs>

export default meta

type Story = StoryObj<typeof meta>

// The demo-app's "Basic tabs" section verbatim (TabBarDemo.swift): Home /
// Search / Profile, each a `Label(_, systemImage:)` — house, magnifyingglass,
// person — over a sample content panel.
const BasicTabs = ({ label = "Basic tabs" }: { label?: string }) => (
  <Tabs aria-label={label}>
    <Tabs.Item value="home" label="Home" icon={<Icon name="house" />}>
      Home panel
    </Tabs.Item>
    <Tabs.Item value="search" label="Search" icon={<Icon name="search" />}>
      Search panel
    </Tabs.Item>
    <Tabs.Item value="profile" label="Profile" icon={<Icon name="person" />}>
      Profile panel
    </Tabs.Item>
  </Tabs>
)

// A live, controlled bar — the demo-app "Controlled" section (`TabView(selection:)`
// over a `Stateful("home")`), with the committed value echoed underneath.
const ControlledTabs = () => {
  const [value, setValue] = useState("home")
  return (
    <Stack gap="var(--lq-space-8)">
      <Tabs aria-label="Controlled main" value={value} onChange={setValue}>
        <Tabs.Item value="home" label="Home" icon={<Icon name="house" />}>
          Home panel
        </Tabs.Item>
        <Tabs.Item value="search" label="Search" icon={<Icon name="search" />}>
          Search panel
        </Tabs.Item>
        <Tabs.Item value="profile" label="Profile" icon={<Icon name="person" />}>
          Profile panel
        </Tabs.Item>
      </Tabs>
      <Caption>{value}</Caption>
    </Stack>
  )
}

export const Default: Story = {
  render: () => (
    // No wrapper styling: the page renders Tabs 1:1 with the engine; layout
    // and prose come only from the sanctioned story-kit primitives (ADR-0020).
    <Stack>
      <StoryBlock
        title="Styles"
        details="The demo-app's two structural sections — Basic tabs (Home / Search / Profile, no badges) and With badges (numeric 8 on Inbox, string ! on Alerts) — plus the React-only Navigation bar arm: every item carries an href, so the bar renders as a <nav> landmark of real anchors with aria-current on the selected link and no panel. Each tab stacks its icon over its caption; each badge pins to its icon's top-right corner and persists across selection."
      >
        <Row gap="var(--lq-space-24)" align="start">
          <Stack gap="var(--lq-space-8)">
            <BasicTabs />
            <Caption>basic tabs</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)">
            <Tabs aria-label="With badges">
              <Tabs.Item value="inbox" label="Inbox" icon={<Icon name="tray" />} badge={8}>
                Inbox panel
              </Tabs.Item>
              <Tabs.Item value="sent" label="Sent" icon={<Icon name="paperplane" />}>
                Sent panel
              </Tabs.Item>
              <Tabs.Item value="alerts" label="Alerts" icon={<Icon name="bell" />} badge="!">
                Alerts panel
              </Tabs.Item>
            </Tabs>
            <Caption>with badges</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)">
            <Tabs aria-label="Navigation bar" value="#docs">
              <Tabs.Item href="#home" label="Home" icon={<Icon name="house" />} />
              <Tabs.Item href="#docs" label="Docs" icon={<Icon name="doc-text" />} />
              <Tabs.Item href="#search" label="Search" icon={<Icon name="search" />} />
            </Tabs>
            <Caption>navigation bar</Caption>
          </Stack>
        </Row>
      </StoryBlock>

      <StoryBlock
        title="States"
        details="Rest, the whole bar disabled (the demo-app's States section — SwiftUI has no per-tab disable), and the React-only per-item disabled tab. Every tab carries an icon: `Tabs.Item`'s `icon` prop is required, mirroring the reference bar's `Label(_, systemImage:)` cells."
      >
        <Row gap="var(--lq-space-24)" align="start">
          <Stack gap="var(--lq-space-8)">
            <BasicTabs label="Rest" />
            <Caption>rest</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)">
            <Tabs aria-label="Disabled" disabled>
              <Tabs.Item value="home" label="Home" icon={<Icon name="house" />}>
                Home panel
              </Tabs.Item>
              <Tabs.Item value="search" label="Search" icon={<Icon name="search" />}>
                Search panel
              </Tabs.Item>
              <Tabs.Item value="profile" label="Profile" icon={<Icon name="person" />}>
                Profile panel
              </Tabs.Item>
            </Tabs>
            <Caption>disabled</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)">
            <Tabs aria-label="Item disabled">
              <Tabs.Item value="home" label="Home" icon={<Icon name="house" />}>
                Home panel
              </Tabs.Item>
              <Tabs.Item value="search" label="Search" icon={<Icon name="search" />} disabled>
                Search panel
              </Tabs.Item>
              <Tabs.Item value="profile" label="Profile" icon={<Icon name="person" />}>
                Profile panel
              </Tabs.Item>
            </Tabs>
            <Caption>per-item disabled</Caption>
          </Stack>
        </Row>
      </StoryBlock>

      <StoryBlock
        title="Tint palette"
        details="The demo-app's Tint palette section — the selected chip/label accent across the LiquidColor tints (default blue)."
      >
        <Row gap="var(--lq-space-12)" justify="center">
          {LIQUID_COLORS.map((tint) => (
            <Stack key={tint} gap="var(--lq-space-8)" align="center">
              <Tabs aria-label={`${tint} tabs`} tint={tint}>
                <Tabs.Item value="home" label="Home" icon={<Icon name="house" />}>
                  Home panel
                </Tabs.Item>
                <Tabs.Item value="search" label="Search" icon={<Icon name="search" />}>
                  Search panel
                </Tabs.Item>
                <Tabs.Item value="profile" label="Profile" icon={<Icon name="person" />}>
                  Profile panel
                </Tabs.Item>
              </Tabs>
              <Caption>{tint}</Caption>
            </Stack>
          ))}
        </Row>
      </StoryBlock>

      <StoryBlock
        title="Layout"
        details="contentPlacement — which side of the bar the active panel is rendered on. `top` (default) is the reference iOS arrangement, content above a bottom bar; `bottom` puts the bar first. The regions are reordered in the DOM, so reading and focus order follow the arrangement on screen."
      >
        <Row gap="var(--lq-space-24)" align="start">
          <Stack gap="var(--lq-space-8)">
            <BasicTabs label="Content on top" />
            <Caption>contentPlacement=top</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)">
            <Tabs aria-label="Content on bottom" contentPlacement="bottom">
              <Tabs.Item value="home" label="Home" icon={<Icon name="house" />}>
                Home panel
              </Tabs.Item>
              <Tabs.Item value="search" label="Search" icon={<Icon name="search" />}>
                Search panel
              </Tabs.Item>
              <Tabs.Item value="profile" label="Profile" icon={<Icon name="person" />}>
                Profile panel
              </Tabs.Item>
            </Tabs>
            <Caption>contentPlacement=bottom</Caption>
          </Stack>
        </Row>
      </StoryBlock>

      <StoryBlock
        title="Controlled"
        details="A live, controlled tab bar — value + onChange round-trip through parent state; the caption mirrors the committed value."
      >
        <ControlledTabs />
      </StoryBlock>
    </Stack>
  ),
}
