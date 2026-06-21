import type { Meta, StoryObj } from "@storybook/react"
import { Icon } from "../../icon"
import { LIQUID_COLORS } from "../../liquid-component-props"
import { Caption, Grid, Row, SectionCard, Stack, StorySection } from "../../story-kit"
import { Toggle } from "./toggle"

const meta = {
  title: "Controls/Toggle",
  component: Toggle,
  args: { "aria-label": "Setting" },
  argTypes: {
    checked: { control: "boolean" },
    defaultChecked: { control: "boolean" },
    disabled: { control: "boolean" },
    tint: { control: "select", options: LIQUID_COLORS },
  },
} satisfies Meta<typeof Toggle>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    // No wrapper styling: the page renders Toggles 1:1 with the engine; layout
    // and prose come only from the sanctioned story-kit primitives (ADR-0020).
    <Stack>
      <SectionCard>
        <StorySection title="States & Content">
          {/* Vertical list with a leading text label per row — mirrors the iOS
              sim switch-states--default cell. Row gap via the toggle row-gap
              token so spacing stays in sync with the token vocabulary. */}
          <Stack gap="var(--lq-space-20)">
            <Row gap="var(--lq-space-12)" justify="space-between">
              <Caption>On</Caption>
              <Toggle aria-label="On" defaultChecked />
            </Row>
            <Row gap="var(--lq-space-12)" justify="space-between">
              <Caption>Off</Caption>
              <Toggle aria-label="Off" />
            </Row>
            <Row gap="var(--lq-space-12)" justify="space-between">
              <Caption>Disabled on</Caption>
              <Toggle aria-label="Disabled on" disabled defaultChecked />
            </Row>
            <Row gap="var(--lq-space-12)" justify="space-between">
              <Caption>Disabled off</Caption>
              <Toggle aria-label="Disabled off" disabled />
            </Row>
          </Stack>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="Button style">
          {/* Button-variant (SwiftUI .toggleStyle(.button)): no sliding thumb.
              State-driven look — checked = translucent prominent fill, unchecked
              = borderless, disabled = darker gray (both checked + unchecked).
              The `tint` prop is the accent (checked fill + unchecked label) and
              follows the palette — default systemBlue, here also shown with red.
              Disabled greys the icon but keeps the checked tint fill. Each button
              carries an `Icon` glyph (decorative); aria-label is the accessible
              name. The icon inherits the button colour via currentColor, so it
              recolours with state. */}
          <Stack gap="var(--lq-space-12)">
            {/* Primary (blue) */}
            <Row gap="var(--lq-space-12)">
              <Toggle aria-label="Bold" variant="button" defaultChecked>
                <Icon name="bold" />
                Bold
              </Toggle>
              <Toggle aria-label="Italic" variant="button">
                <Icon name="italic" />
                Italic
              </Toggle>
              <Toggle aria-label="Underline disabled checked" variant="button" disabled defaultChecked>
                <Icon name="underline" />
                Underline
              </Toggle>
              <Toggle aria-label="Strikethrough disabled" variant="button" disabled>
                <Icon name="strikethrough" />
                Strikethrough
              </Toggle>
            </Row>
            {/* Tinted (red) — tint from the palette */}
            <Row gap="var(--lq-space-12)">
              <Toggle aria-label="Bold red" variant="button" tint="red" defaultChecked>
                <Icon name="bold" />
                Bold
              </Toggle>
              <Toggle aria-label="Italic red" variant="button" tint="red">
                <Icon name="italic" />
                Italic
              </Toggle>
              <Toggle aria-label="Underline red disabled checked" variant="button" tint="red" disabled defaultChecked>
                <Icon name="underline" />
                Underline
              </Toggle>
              <Toggle aria-label="Strikethrough red disabled" variant="button" tint="red" disabled>
                <Icon name="strikethrough" />
                Strikethrough
              </Toggle>
            </Row>
          </Stack>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="Tint palette">
          {/* 4-per-row adaptive grid — matches the iOS TintSweep(minWidth: 64)
              4-column layout visible in the sim tint-palette cells. */}
          <Grid cols={4} gap="var(--lq-space-12)">
            {LIQUID_COLORS.map((tint) => (
              <Toggle key={tint} aria-label={`${tint} on`} tint={tint} defaultChecked />
            ))}
          </Grid>
        </StorySection>
      </SectionCard>
    </Stack>
  ),
}
