"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Caption, Row, Stack, StoryBlock } from "../../story-kit"
import { SearchField } from "./search-field"

/**
 * SearchField stories — LQ-746 (Phase 5).
 *
 * `Default` is a single idle field carrying a two-scope collection — the story
 * the e2e suite drives (idle → focus reveals cancel → typing reveals the clear
 * glyph + scope bar). `Gallery` renders the three locked StorySections from
 * spec.md ("States", "Content", "Layout"). No in-story provider wrappers —
 * dark scheme is the Storybook global toggle (ADR-0020, `no_story_styling`).
 */
const meta = {
  title: "Controls/SearchField",
  component: SearchField,
} satisfies Meta<typeof SearchField>

export default meta

type Story = StoryObj<typeof meta>

/** The idle single field the e2e suite exercises — scopes reveal on typing. */
export const Default: Story = {
  args: { "aria-label": "Search components", placeholder: "Search components" },
  render: (args) => (
    <SearchField {...args}>
      <SearchField.Scope value="all">All</SearchField.Scope>
      <SearchField.Scope value="installed">Installed</SearchField.Scope>
    </SearchField>
  ),
}

// A controlled, live example — owns its own query-text state so `value` +
// `onChange` drive the field from real typing, not a fixed defaultValue
// snapshot.
const LiveSearchField = () => {
  const [text, setText] = useState("")
  return (
    <Stack gap="var(--lq-space-8)">
      <SearchField aria-label="Controlled search" value={text} onChange={setText} placeholder="Search…" />
      <Caption>{text || "(empty)"}</Caption>
    </Stack>
  )
}

/** The catalog gallery — the locked StorySections rendered light + dark. */
export const Gallery: Story = {
  render: () => (
    <Stack>
      <StoryBlock title="States" details="idle, focused-empty, typing-filtered, cleared, and disabled.">
        <Row gap="var(--lq-space-12)">
          <SearchField aria-label="Search components" placeholder="Search components" />
          <SearchField aria-label="Search components" placeholder="Search components" defaultActive />
          <SearchField aria-label="Search components" defaultValue="glass" defaultActive>
            <SearchField.Scope value="all">All</SearchField.Scope>
            <SearchField.Scope value="installed">Installed</SearchField.Scope>
          </SearchField>
          <SearchField aria-label="Search components" placeholder="Search components" disabled />
        </Row>
      </StoryBlock>

      <StoryBlock title="Content" details="with and without a scope bar; two-scope and three-scope collections.">
        <Row gap="var(--lq-space-12)">
          <SearchField aria-label="Search components" placeholder="Search components" />
          <SearchField aria-label="Search components" defaultValue="glass" defaultActive>
            <SearchField.Scope value="all">All</SearchField.Scope>
            <SearchField.Scope value="installed">Installed</SearchField.Scope>
          </SearchField>
          <SearchField aria-label="Search components" defaultValue="glass" defaultActive>
            <SearchField.Scope value="all">All</SearchField.Scope>
            <SearchField.Scope value="installed">Installed</SearchField.Scope>
            <SearchField.Scope value="updated">Updated</SearchField.Scope>
          </SearchField>
        </Row>
      </StoryBlock>

      <StoryBlock
        title="Layout"
        details="the field + scope-bar unit at container-fill width, trailing cancel arrangement."
      >
        <Row gap="var(--lq-space-12)">
          <SearchField aria-label="Search components" defaultValue="glass" defaultActive>
            <SearchField.Scope value="all">All</SearchField.Scope>
            <SearchField.Scope value="installed">Installed</SearchField.Scope>
          </SearchField>
        </Row>
      </StoryBlock>

      <StoryBlock
        title="Controlled"
        details="A live, controlled field — value + onChange round-trip through parent state; the caption mirrors the committed query text."
      >
        <LiveSearchField />
      </StoryBlock>
    </Stack>
  ),
}
