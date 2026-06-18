import type { Meta, StoryObj } from "@storybook/react"
import { LIQUID_COLORS } from "../../liquid-component-props"
import { Caption, Grid, Row, Stack, StorySection } from "../../story-kit"
import { TextField } from "./text-field"

const meta = {
  title: "Controls/TextField",
  component: TextField,
  args: { "aria-label": "Field" },
  argTypes: {
    value: { control: "text" },
    defaultValue: { control: "text" },
    disabled: { control: "boolean" },
    secure: { control: "boolean" },
    multiline: { control: "boolean" },
    variant: { control: "select", options: ["automatic", "plain", "rounded"] },
    tint: { control: "select", options: LIQUID_COLORS },
  },
} satisfies Meta<typeof TextField>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    // No wrapper styling: the page renders TextFields 1:1 with the engine;
    // layout and prose come only from sanctioned story-kit primitives (ADR-0020).
    <Stack>
      <StorySection title="Styles">
        {/* The three SwiftUI textFieldStyle variants: rounded draws the glass
            shell; automatic and plain are borderless (iOS 26 behaviour).
            Mirrors the sim Styles section light + dark. */}
        <Stack gap="var(--lq-space-12)">
          <Row gap="var(--lq-space-12)">
            <Caption>rounded</Caption>
            <TextField aria-label="Rounded" variant="rounded" placeholder="Placeholder" />
          </Row>
          <Row gap="var(--lq-space-12)">
            <Caption>automatic</Caption>
            <TextField aria-label="Automatic" variant="automatic" placeholder="Placeholder" />
          </Row>
          <Row gap="var(--lq-space-12)">
            <Caption>plain</Caption>
            <TextField aria-label="Plain" variant="plain" placeholder="Placeholder" />
          </Row>
        </Stack>
      </StorySection>

      <StorySection title="Content">
        {/* Single-line, secure (masked dots), and multiline variants.
            Mirrors the sim Content section light + dark. */}
        <Stack gap="var(--lq-space-12)">
          <Row gap="var(--lq-space-12)">
            <Caption>single-line</Caption>
            <TextField aria-label="Editable" variant="rounded" defaultValue="Editable" />
          </Row>
          <Row gap="var(--lq-space-12)">
            <Caption>secure</Caption>
            <TextField aria-label="Password" variant="rounded" secure defaultValue="password" placeholder="Password" />
          </Row>
          <Row gap="var(--lq-space-12)">
            <Caption>multiline</Caption>
            <TextField
              aria-label="Multiline"
              variant="rounded"
              multiline
              lineLimit={{ min: 2, max: 4 }}
              defaultValue={"Line one\nLine two"}
              placeholder="Multiline"
            />
          </Row>
        </Stack>
      </StorySection>

      <StorySection title="States & Content">
        {/* Enabled and disabled field shells. Mirrors the sim States section
            light + dark. */}
        <Stack gap="var(--lq-space-12)">
          <Row gap="var(--lq-space-12)">
            <Caption>enabled</Caption>
            <TextField aria-label="Enabled" variant="rounded" placeholder="Placeholder" />
          </Row>
          <Row gap="var(--lq-space-12)">
            <Caption>disabled</Caption>
            <TextField aria-label="Disabled" variant="rounded" disabled placeholder="Placeholder" />
          </Row>
        </Stack>
      </StorySection>

      <StorySection title="Tint palette">
        {/* The caret / selection accent across all thirteen LiquidColor tints.
            Mirrors the sim Tint palette section — 2-column grid with seeded
            content "Aa" per cell to match refs/sim/text-field/light/tint-palette--grid.png. */}
        <Grid cols={2} gap="var(--lq-space-8)">
          {LIQUID_COLORS.map((tint) => (
            <TextField key={tint} aria-label={`${tint} tint`} variant="rounded" tint={tint} defaultValue="Aa" />
          ))}
        </Grid>
      </StorySection>
    </Stack>
  ),
}
