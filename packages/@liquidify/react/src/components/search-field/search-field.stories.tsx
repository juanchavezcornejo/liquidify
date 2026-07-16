"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { Row, Stack, StoryBlock } from "../../story-kit"
// TEMPORARY (Phase-5 staging): the SearchField CSS lives in the staging file
// `src/styles/phase5/search-field.css` (outside the forbidden shared
// `styles.css` aggregate and the GENERATED `styles/components/` dir). Importing
// it here lets Storybook + the e2e harness render the real surface without
// touching a shared file. The serial lander merges the staging rules into
// `styles.css` and removes both the file AND this import.
import "../../styles/phase5/search-field.css"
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
    </Stack>
  ),
}
