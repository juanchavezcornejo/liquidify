import type { Meta, StoryObj } from "@storybook/react"
import { Icon } from "../../icon"
import { Caption, Row, SectionCard, Stack, StorySection } from "../../story-kit"
import { Menu, type MenuItem, type MenuSection, type MenuSubmenu } from "./menu"

const BASIC_ITEMS: MenuItem[] = [
  { kind: "item", label: "Copy" },
  { kind: "item", label: "Paste" },
  { kind: "item", label: "Cut" },
]

const ACTION_ITEMS: MenuItem[] = [
  { kind: "item", label: "Share" },
  { kind: "item", label: "Duplicate" },
  { kind: "item", label: "Delete", role: "destructive" },
]

const SECTIONS: (MenuItem | MenuSection)[] = [
  {
    kind: "section",
    label: "Edit",
    items: [
      { kind: "item", label: "Cut" },
      { kind: "item", label: "Copy" },
      { kind: "item", label: "Paste" },
    ],
  },
  {
    kind: "section",
    items: [{ kind: "item", label: "Delete", role: "destructive" }],
  },
]

const SUBMENU_ITEMS: (MenuItem | MenuSubmenu)[] = [
  { kind: "item", label: "New File" },
  {
    kind: "submenu",
    label: "Open Recent",
    items: [
      { kind: "item", label: "document.txt" },
      { kind: "item", label: "notes.md" },
    ],
  },
  { kind: "item", label: "Save" },
]

const meta = {
  title: "Controls/Menu",
  component: Menu,
  args: { label: "Actions", items: BASIC_ITEMS },
  argTypes: {
    style: { control: "select", options: ["menu", "button"] },
    size: { control: "select", options: ["small", "regular"] },
    disabled: { control: "boolean" },
  },
} satisfies Meta<typeof Menu>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <Stack>
      <SectionCard>
        <StorySection title="Styles">
          {/* Default (menu) style — plain accent-text trigger, no pill chrome.
              Maps to SwiftUI .menuStyle(.automatic) / .menuStyle(.menu). */}
          <Row gap="var(--lq-space-12)">
            <Stack gap="var(--lq-space-8)">
              <Caption>Menu style (default)</Caption>
              <Menu label="Actions" items={BASIC_ITEMS} />
            </Stack>
            {/* Button style — pill glass-anchor trigger + trailing chevron.
                Maps to SwiftUI .menuStyle(.button). */}
            <Stack gap="var(--lq-space-8)">
              <Caption>Button style</Caption>
              <Menu label="Actions" items={BASIC_ITEMS} style="button" />
            </Stack>
            {/* Menu style with leading icon slot — mirrors the iOS sim
                overview.png "Edit" button with ellipsis.circle glyph. */}
            <Stack gap="var(--lq-space-8)">
              <Caption>With icon</Caption>
              <Menu label="Edit" items={ACTION_ITEMS} icon={<Icon name="ellipsis.circle" />} />
            </Stack>
          </Row>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="States & Content">
          <Row gap="var(--lq-space-12)">
            <Stack gap="var(--lq-space-8)">
              <Caption>Default (closed)</Caption>
              <Menu label="File" items={BASIC_ITEMS} />
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Caption>Open (defaultOpen)</Caption>
              <Menu label="File" items={BASIC_ITEMS} defaultOpen />
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Caption>Disabled</Caption>
              <Menu label="File" items={BASIC_ITEMS} disabled />
            </Stack>
          </Row>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="Roles">
          {/* Sections + destructive role: mirrors refs/sim/menu/light/
              icons-sections-roles--open.png. Labelled section header
              renders as a group aria-label; unlabelled section uses a
              separator before the destructive item. */}
          <Row gap="var(--lq-space-12)">
            <Stack gap="var(--lq-space-8)">
              <Caption>Sections + destructive</Caption>
              <Menu label="Edit" items={SECTIONS} defaultOpen />
            </Stack>
            {/* Submenu drill-in: parent row shows trailing › chevron and
                aria-haspopup="menu"; mirrors nested-submenu--open.png. */}
            <Stack gap="var(--lq-space-8)">
              <Caption>Submenu</Caption>
              <Menu label="File" items={SUBMENU_ITEMS} defaultOpen />
            </Stack>
          </Row>
        </StorySection>
      </SectionCard>
    </Stack>
  ),
}

export const Sizes: Story = {
  render: () => (
    <Stack>
      <SectionCard>
        <StorySection title="Sizes">
          {/* Button-style trigger only has a size axis; menu-style has no
              pill geometry so size has no visual effect. Authenticated
              reference frames: small + regular only (SizeSweep). */}
          <Row gap="var(--lq-space-12)">
            <Stack gap="var(--lq-space-8)">
              <Caption>Regular (default)</Caption>
              <Menu label="Actions" items={BASIC_ITEMS} style="button" size="regular" />
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Caption>Small</Caption>
              <Menu label="Actions" items={BASIC_ITEMS} style="button" size="small" />
            </Stack>
          </Row>
        </StorySection>
      </SectionCard>
    </Stack>
  ),
}

export const EdgeCases: Story = {
  render: () => (
    <Stack>
      <SectionCard>
        <StorySection title="States & Content">
          <Row gap="var(--lq-space-12)">
            <Stack gap="var(--lq-space-8)">
              <Caption>Disabled (whole control)</Caption>
              <Menu label="Actions" items={BASIC_ITEMS} disabled />
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Caption>Disabled item in panel</Caption>
              <Menu
                label="Actions"
                items={[
                  { kind: "item", label: "Copy" },
                  { kind: "item", label: "Paste", disabled: true },
                  { kind: "item", label: "Cut" },
                ]}
                defaultOpen
              />
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Caption>Destructive only</Caption>
              <Menu
                label="Danger"
                items={[{ kind: "item", label: "Delete Everything", role: "destructive" }]}
                defaultOpen
              />
            </Stack>
          </Row>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="Styles">
          <Row gap="var(--lq-space-12)">
            <Stack gap="var(--lq-space-8)">
              <Caption>Button style open</Caption>
              <Menu label="Options" items={ACTION_ITEMS} style="button" defaultOpen />
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Caption>Button style disabled</Caption>
              <Menu label="Options" items={ACTION_ITEMS} style="button" disabled />
            </Stack>
          </Row>
        </StorySection>
      </SectionCard>
    </Stack>
  ),
}
