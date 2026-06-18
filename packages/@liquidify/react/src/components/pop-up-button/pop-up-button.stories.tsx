import type { Meta, StoryObj } from "@storybook/react"
import { Icon } from "../../icon"
import { LIQUID_COLORS } from "../../liquid-component-props"
import { Caption, Grid, Row, SectionCard, Stack, StorySection } from "../../story-kit"
import { PopUpButton, type PopUpItem } from "./pop-up-button"

const SIZE_ITEMS: PopUpItem[] = [
  { value: "small", label: "Small" },
  { value: "medium", label: "Medium" },
  { value: "large", label: "Large" },
]

const ACTION_ITEMS: PopUpItem[] = [
  { value: "copy", label: "Copy" },
  { value: "paste", label: "Paste" },
  { value: "delete", label: "Delete", role: "destructive" },
]

const meta = {
  title: "Controls/PopUpButton",
  component: PopUpButton,
  args: { "aria-label": "Size", items: SIZE_ITEMS },
  argTypes: {
    variant: { control: "select", options: ["selection", "action", "split"] },
    disabled: { control: "boolean" },
    tint: { control: "select", options: LIQUID_COLORS },
  },
} satisfies Meta<typeof PopUpButton>

export default meta

type Story = StoryObj<typeof meta>

const MIXED_ITEMS: PopUpItem[] = [
  { value: "save", label: "Save" },
  { value: "share", label: "Share" },
  { value: "disabled-item", label: "Archived", disabled: true },
  { value: "delete", label: "Delete", role: "destructive" },
]

export const Default: Story = {
  render: () => (
    <Stack>
      <SectionCard>
        <StorySection title="Styles">
          {/* Selection (Picker.menu) form — label shows current value; ✓ on selected item */}
          <Row gap="var(--lq-space-12)">
            <Stack gap="var(--lq-space-8)">
              <Caption>Selection (default)</Caption>
              <PopUpButton aria-label="Size" items={SIZE_ITEMS} defaultValue="medium" />
            </Stack>
            {/* Action (Menu) form — fixed label; no persistent selection */}
            <Stack gap="var(--lq-space-8)">
              <Caption>Action</Caption>
              <PopUpButton aria-label="Options" items={ACTION_ITEMS} variant="action" label="Options" />
            </Stack>
            {/* Split form — label area fires primaryAction; disclosure opens menu.
                icon slot carries the arrow.up.forward.app glyph via Icon registry. */}
            <Stack gap="var(--lq-space-8)">
              <Caption>Split</Caption>
              <PopUpButton
                aria-label="Open"
                items={ACTION_ITEMS}
                variant="split"
                label="Open"
                icon={<Icon name="arrow.up.forward.app" />}
                onPrimaryAction={() => {}}
              />
            </Stack>
          </Row>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="States & Content">
          <Row gap="var(--lq-space-12)">
            <Stack gap="var(--lq-space-8)">
              <Caption>Default</Caption>
              <PopUpButton aria-label="Size" items={SIZE_ITEMS} />
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Caption>With label</Caption>
              <PopUpButton aria-label="Color" items={SIZE_ITEMS} label="Pick a size" />
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Caption>Disabled</Caption>
              <PopUpButton aria-label="Size (disabled)" items={SIZE_ITEMS} disabled />
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Caption>With disabled item</Caption>
              <PopUpButton aria-label="Actions" items={MIXED_ITEMS} variant="action" label="More" />
            </Stack>
          </Row>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="Tint palette">
          {/* 2-per-row adaptive grid matching the iOS sim tint palette layout */}
          <Grid cols={2} gap="var(--lq-space-12)">
            {LIQUID_COLORS.map((tint) => (
              <PopUpButton key={tint} aria-label={`${tint} menu`} items={SIZE_ITEMS} tint={tint} label="Menu" />
            ))}
          </Grid>
        </StorySection>
      </SectionCard>
    </Stack>
  ),
}

export const Roles: Story = {
  render: () => (
    <Stack>
      <SectionCard>
        <StorySection title="Roles">
          <Row gap="var(--lq-space-16)">
            <Stack gap="var(--lq-space-8)">
              <Caption>Selection variant — listbox panel</Caption>
              <PopUpButton aria-label="Size" items={SIZE_ITEMS} defaultValue="medium" />
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Caption>Action variant — menu panel</Caption>
              <PopUpButton aria-label="Options" items={ACTION_ITEMS} variant="action" label="Options" />
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Caption>Split variant — disclosure + primary</Caption>
              <PopUpButton
                aria-label="Open"
                items={ACTION_ITEMS}
                variant="split"
                label="Open"
                icon={<Icon name="arrow.up.forward.app" />}
                onPrimaryAction={() => {}}
              />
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
              <Caption>Disabled whole control</Caption>
              <PopUpButton aria-label="Size" items={SIZE_ITEMS} defaultValue="medium" disabled />
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Caption>Destructive item</Caption>
              <PopUpButton aria-label="Actions" items={MIXED_ITEMS} variant="action" label="More" />
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Caption>Pre-opened selection (defaultOpen)</Caption>
              <PopUpButton aria-label="Size (open)" items={SIZE_ITEMS} defaultOpen defaultValue="large" />
            </Stack>
          </Row>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="Styles">
          <Row gap="var(--lq-space-12)">
            <Stack gap="var(--lq-space-8)">
              <Caption>Action menu open — frosted-glass panel</Caption>
              <PopUpButton aria-label="Options" items={ACTION_ITEMS} variant="action" label="Options" defaultOpen />
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Caption>Tint trigger — panel chrome stays neutral</Caption>
              <PopUpButton
                aria-label="Menu (tint open)"
                items={SIZE_ITEMS}
                tint="blue"
                label="Menu"
                defaultOpen
                defaultValue="medium"
              />
            </Stack>
          </Row>
        </StorySection>
      </SectionCard>
    </Stack>
  ),
}
