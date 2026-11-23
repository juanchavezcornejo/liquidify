"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Caption, Row, Stack, StoryBlock } from "../../story-kit"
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

// A controlled, live example — owns its own open state so `open` +
// `onOpenChange` drive presentation from a real gesture, not the menu's own
// internal defaultOpen state.
const LiveMenu = (): React.ReactElement => {
  const [open, setOpen] = useState(false)
  return (
    <Stack gap="var(--lq-space-8)" align="center">
      <Menu label="Controlled" aria-label="Controlled" items={BASIC_ITEMS} open={open} onOpenChange={setOpen} />
      <Caption>{open ? "open" : "closed"}</Caption>
    </Stack>
  )
}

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

    <StoryBlock
      title="Controlled"
      details="A live, controlled menu — open + onOpenChange round-trip through parent state; the caption mirrors the presentation state."
    >
      <LiveMenu />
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

// Separate regression story keeps the existing gallery and its visual baselines
// unchanged while exercising the recursive public MenuNode contract.
const RecursiveMenu = (): React.ReactElement => {
  const [selected, setSelected] = useState(0)
  const [firstPresent, setFirstPresent] = useState(true)
  const [deepestPresent, setDeepestPresent] = useState(true)
  const leafItems: MenuNode[] = [
    { kind: "item", id: "disabled", label: "Unavailable", disabled: true },
    ...(firstPresent
      ? [{ kind: "item" as const, id: "first", label: "First", onSelect: () => setSelected((n) => n + 1) }]
      : []),
    { kind: "item", id: "last", label: "Last", onSelect: () => setSelected((n) => n + 1) },
  ]
  const items: MenuNode[] = [
    {
      kind: "section",
      id: "commands",
      label: "Commands",
      items: [
        {
          kind: "submenu",
          id: "more",
          label: "More",
          items: [
            {
              kind: "section",
              id: "nested-section",
              label: "Nested section",
              items: [
                {
                  kind: "submenu",
                  id: "deeper",
                  label: "Deeper",
                  items: deepestPresent
                    ? [{ kind: "submenu", id: "deepest", label: "Deepest", items: leafItems }]
                    : [{ kind: "item", id: "fallback", label: "Fallback" }],
                },
              ],
            },
          ],
        },
      ],
    },
  ]
  return (
    <Stack>
      <Menu label="Recursive commands" items={items} />
      <Caption>Selections: {selected}</Caption>
      <button type="button" onClick={() => setFirstPresent(false)}>
        Remove first child
      </button>
      <button type="button" onClick={() => setDeepestPresent(false)}>
        Remove deepest submenu
      </button>
    </Stack>
  )
}

export const Recursive: Story = { render: () => <RecursiveMenu /> }
