"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Icon } from "../../icon"
import { Stack, StoryBlock } from "../../story-kit"
import { GroupBox } from "../group-box/group-box"
import { LabeledContent } from "../labeled-content/labeled-content"
import { List } from "./list"

function ListGallery() {
  const [appearance, setAppearance] = useState("system")
  const [opened, setOpened] = useState(false)
  return (
    <Stack>
      <StoryBlock
        title="Rows"
        details="Grouped rows share GroupBox's solid surface. A disclosure indicator opens a deeper screen; a trailing value stays secondary."
      >
        <List aria-label="Settings">
          <List.Section header="Preferences" footer={opened ? "Appearance opened" : "Choose a preference"}>
            <List.Item label="Appearance" detail={appearance} disclosure onClick={() => setOpened(true)} />
            <List.Item label="Documentation" href="https://liquidify.dev" disclosure />
            <List.Item label="Version" detail="1.0" />
            <List.Item label="Unavailable" onClick={() => {}} disabled />
          </List.Section>
        </List>
      </StoryBlock>
      <StoryBlock
        title="Controlled"
        details="Native radio keyboard behavior, with an accent checkmark for the selected option."
      >
        <List selectionMode="single" value={appearance} onChange={setAppearance} aria-label="Appearance">
          <List.Section>
            <List.Item label="System" value="system" leadingIcon={<Icon name="gear" />} />
            <List.Item label="Light" value="light" />
            <List.Item label="Dark" value="dark" />
          </List.Section>
        </List>
      </StoryBlock>
      <StoryBlock title="Layout" details="The same opaque surface and token typography, with free-form content.">
        <GroupBox label="Preferences">
          <LabeledContent label="Appearance" value={appearance} />
        </GroupBox>
      </StoryBlock>
    </Stack>
  )
}

const meta = { title: "Controls/List", component: ListGallery } satisfies Meta<typeof ListGallery>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {}

/** Native anchors retain their destinations while disabled activation is suppressed. */
export const NavigationLinks: Story = {
  render: () => (
    <List aria-label="Navigation activation">
      <List.Section>
        <List.Item
          label="Disabled destination"
          href="/iframe.html?id=controls-list--navigation-links&amp;viewMode=story#disabled"
          target="_blank"
          disabled
        />
        <List.Item
          label="Enabled destination"
          href="/iframe.html?id=controls-list--navigation-links&amp;viewMode=story#enabled"
          target="_blank"
        />
      </List.Section>
    </List>
  ),
}
