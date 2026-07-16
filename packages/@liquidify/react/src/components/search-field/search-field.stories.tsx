"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { Row, Stack, StoryBlock } from "../../story-kit"
import { SearchField } from "./search-field"

/**
 * SearchField stories — LQ-746 (Phase 5).
 *
 * Minimal scaffold gallery: the three locked StorySections from spec.md
 * ("States", "Content", "Layout"). No in-story provider wrappers — dark
 * scheme is the Storybook global toggle (ADR-0020, `no_story_styling`).
 *
 * @remarks
 * Renders the pre-implementation skeleton — the gallery will visually flesh
 * out once `/implement` lands the real SearchField behind this same API.
 */
const SearchFieldGallery = (): React.ReactElement => {
  return (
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
  )
}

const meta = {
  title: "Controls/SearchField",
  component: SearchFieldGallery,
} satisfies Meta<typeof SearchFieldGallery>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
