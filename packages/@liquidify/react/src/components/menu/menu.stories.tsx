"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { Row, Stack, StoryBlock } from "../../story-kit"
// TEMPORARY (LQ-722): the component CSS lives in the phase-5 staging file until
// the serial lander merges it into styles.css and removes both this import and
// the file. Loaded here so local Storybook / e2e render the panel + rows.
import "../../styles/phase5/menu.css"
import { Menu, type MenuNode } from "./menu"

/**
 * Menu stories — the iOS-26 click-opened, sectioned, nestable command menu.
 * SKELETON (LQ-722 TDD red phase): the trigger renders, but the popover /
 * rows / sections / submenu anatomy is not implemented yet — the real
 * gallery content lands with the implementation phase. No in-story provider
 * wrappers (dark scheme is the Storybook global toggle, ADR-0020).
 */

const BASIC_ITEMS: MenuNode[] = [
  { kind: "item", id: "copy", label: "Copy" },
  { kind: "item", id: "share", label: "Share" },
  { kind: "item", id: "delete", label: "Delete", role: "destructive" },
]

const SECTIONED_ITEMS: MenuNode[] = [
  {
    kind: "section",
    id: "edit",
    label: "Edit",
    items: [
      // Leading icon exercises the reserved MenuRow icon gutter (spec §StorySections).
      { kind: "item", id: "copy", label: "Copy", icon: <span aria-hidden="true">⧉</span> },
      { kind: "item", id: "duplicate", label: "Duplicate" },
    ],
  },
  {
    kind: "submenu",
    id: "open-recent",
    label: "Open Recent",
    items: [
      { kind: "item", id: "doc-1", label: "Document 1" },
      { kind: "item", id: "doc-2", label: "Document 2" },
    ],
  },
  // Unlabelled section → a divider-only group boundary (leading separator),
  // so the hairline lq-menu-separator is gradeable (spec §StorySections).
  {
    kind: "section",
    id: "danger",
    items: [{ kind: "item", id: "delete", label: "Delete", role: "destructive" }],
  },
]

const MenuGallery = (): React.ReactElement => (
  <Stack>
    <StoryBlock title="Styles" details="The default accent-text trigger, and the button-style capsule trigger.">
      <Row gap="var(--lq-space-32)">
        <Menu label="Actions" aria-label="Actions" items={BASIC_ITEMS} />
        <Menu label="Actions" aria-label="Actions" items={BASIC_ITEMS} style="button" />
      </Row>
    </StoryBlock>

    <StoryBlock title="Roles" details="A destructive item (red label) among plain rows.">
      <Menu label="Actions" aria-label="Actions" items={BASIC_ITEMS} />
    </StoryBlock>

    <StoryBlock title="Content" details="Labelled + unlabelled sections and a nested submenu.">
      <Menu label="Actions" aria-label="Actions" items={SECTIONED_ITEMS} />
    </StoryBlock>

    <StoryBlock title="Sizes" details="The small and regular button-menu triggers side by side.">
      <Row gap="var(--lq-space-32)">
        <Menu label="Actions" aria-label="Actions" items={BASIC_ITEMS} style="button" size="small" />
        <Menu label="Actions" aria-label="Actions" items={BASIC_ITEMS} style="button" size="regular" />
      </Row>
    </StoryBlock>

    <StoryBlock title="States & Content" details="Rest and disabled triggers.">
      <Row gap="var(--lq-space-32)">
        <Menu label="Actions" aria-label="Actions" items={BASIC_ITEMS} />
        <Menu label="Actions" aria-label="Actions disabled" items={BASIC_ITEMS} disabled />
      </Row>
    </StoryBlock>
  </Stack>
)

const meta = {
  title: "Controls/Menu",
  component: MenuGallery,
} satisfies Meta<typeof MenuGallery>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
