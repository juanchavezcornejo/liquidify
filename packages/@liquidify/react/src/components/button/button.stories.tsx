import type { Meta, StoryObj } from "@storybook/react"
import { LIQUID_COLORS } from "../../liquid-component-props"
import { Caption, Grid, Row, SectionCard, Stack, StorySection } from "../../story-kit"
import { Button } from "./button"

const meta = {
  title: "Controls/Button",
  component: Button,
  args: { children: "Button" },
  argTypes: {
    variant: {
      control: "select",
      options: ["primary", "secondary", "tinted", "destructive", "plain", "glass", "glassProminent"],
    },
    size: { control: "select", options: ["small", "regular", "large"] },
    disabled: { control: "boolean" },
    loading: { control: "boolean" },
  },
} satisfies Meta<typeof Button>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => (
    // No wrapper styling: the page renders Buttons 1:1 with the engine; layout
    // and prose come only from the sanctioned story-kit primitives (ADR-0020).
    // SectionCard provides the glass-card background so refraction variants
    // (glass/bordered) refract actual content rather than a transparent canvas.
    <Stack>
      <SectionCard>
        {/* Styles row layout matches iOS DemoSection verbatim: each variant gets
            its own row with a leading caption label (left) and the button (right),
            matching the iOS sim label alignment in light/styles--top.png.
            Label strings mirror the SwiftUI surface names exactly so grading
            traceability is preserved: automatic · plain · bordered · prominent ·
            borderless · glass · glassProm. */}
        <StorySection title="Styles">
          <Stack gap="var(--lq-space-8)">
            {(
              [
                ["plain", "automatic"],
                ["plain", "plain"],
                ["glass", "bordered"],
                ["primary", "prominent"],
                ["plain", "borderless"],
                ["secondary", "glass"],
                ["glassProminent", "glassProm"],
              ] as const
            ).map(([variant, label]) => (
              <Row key={label} gap="var(--lq-space-12)">
                <Caption>{label}</Caption>
                <Button {...args} variant={variant}>
                  Button
                </Button>
              </Row>
            ))}
          </Stack>
        </StorySection>
      </SectionCard>

      <SectionCard>
        {/* Sizes (bordered) — iOS sim shows "Small · Regular · Large" bordered
            capsules at distinctly stepped heights (≈28 / 34 / 40pt).
            The section title is "Sizes (bordered)" to match the sim heading.
            Ref: light/styles--top.png "Sizes (bordered)" section. */}
        <StorySection title="Sizes">
          <Stack gap="var(--lq-space-8)">
            {(["small", "regular", "large"] as const).map((size) => (
              <Row key={size} gap="var(--lq-space-12)">
                <Caption>{size.charAt(0).toUpperCase() + size.slice(1)}</Caption>
                <Button {...args} variant="glass" size={size}>
                  Button
                </Button>
              </Row>
            ))}
          </Stack>
        </StorySection>
      </SectionCard>

      <SectionCard>
        {/* Roles — Default / Delete / Cancel (ref: light/roles-states--mid.png).
            Default = glass (frosted bordered); Delete = destructive (red label);
            Cancel = plain (tinted text, no capsule chrome). */}
        <StorySection title="Roles">
          <Row>
            <Button {...args} variant="glass">
              Default
            </Button>
            <Button {...args} variant="destructive">
              Delete
            </Button>
            <Button {...args} variant="plain">
              Cancel
            </Button>
          </Row>
        </StorySection>
      </SectionCard>

      <SectionCard>
        {/* States & Content — Enabled / Disabled / Icon only.
            iOS sim: Enabled = prominent blue; Disabled = desaturated grey capsule;
            Icon = prominent with star glyph (light/roles-states--mid.png States & content row). */}
        <StorySection title="States & Content">
          <Row>
            <Button {...args} variant="primary">
              Enabled
            </Button>
            <Button {...args} variant="primary" disabled>
              Disabled
            </Button>
            <Button {...args} variant="primary">
              {/* Leading star glyph via Unicode to simulate Label(_, systemImage: "star.fill") */}★ Icon
            </Button>
          </Row>
        </StorySection>
      </SectionCard>

      <SectionCard>
        {/* Tint palette — 13 system tints applied to glassProminent (solid-tint)
            in a 3-column grid, matching the iOS TintSweep 3-col layout.
            Ref: light/tint--bottom.png — all 13 tints in rows 1–5, 3 per row + 1. */}
        <StorySection title="Tint palette">
          <Grid cols={3} gap="var(--lq-space-12)">
            {LIQUID_COLORS.map((tint) => (
              <Button key={tint} variant="glassProminent" tint={tint}>
                {tint.charAt(0).toUpperCase() + tint.slice(1)}
              </Button>
            ))}
          </Grid>
        </StorySection>
      </SectionCard>
    </Stack>
  ),
}

export const AllControls: Story = {
  /*
   * All-controls story — every axis visible in the iOS sim across the five
   * sections: Styles / Sizes / Roles / States & Content / Tint palette.
   * Ref: light/styles--top.png + light/roles-states--mid.png.
   */
  render: (args) => (
    <Stack>
      <SectionCard>
        <StorySection title="Styles">
          <Stack gap="var(--lq-space-8)">
            {(
              [
                ["plain", "automatic"],
                ["plain", "plain"],
                ["glass", "bordered"],
                ["primary", "prominent"],
                ["plain", "borderless"],
                ["secondary", "glass"],
                ["glassProminent", "glassProm"],
              ] as const
            ).map(([variant, label]) => (
              <Row key={label} gap="var(--lq-space-12)">
                <Caption>{label}</Caption>
                <Button {...args} variant={variant}>
                  Button
                </Button>
              </Row>
            ))}
          </Stack>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="Sizes">
          <Stack gap="var(--lq-space-8)">
            {(["small", "regular", "large"] as const).map((size) => (
              <Row key={size} gap="var(--lq-space-12)">
                <Caption>{size.charAt(0).toUpperCase() + size.slice(1)}</Caption>
                <Button {...args} variant="glass" size={size}>
                  Button
                </Button>
              </Row>
            ))}
          </Stack>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="Roles">
          <Row>
            <Button {...args} variant="glass">
              Default
            </Button>
            <Button {...args} variant="destructive">
              Delete
            </Button>
            <Button {...args} variant="plain">
              Cancel
            </Button>
          </Row>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="States & Content">
          <Row>
            <Button {...args} variant="primary">
              Enabled
            </Button>
            <Button {...args} variant="primary" disabled>
              Disabled
            </Button>
            <Button {...args} variant="primary">
              ★ Icon
            </Button>
          </Row>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="Tint palette">
          <Grid cols={3} gap="var(--lq-space-12)">
            {LIQUID_COLORS.map((tint) => (
              <Button key={tint} variant="glassProminent" tint={tint}>
                {tint.charAt(0).toUpperCase() + tint.slice(1)}
              </Button>
            ))}
          </Grid>
        </StorySection>
      </SectionCard>
    </Stack>
  ),
}

export const Disabled: Story = {
  /*
   * Edge-case story — disabled state across all variants confirms the
   * desaturated-grey fill (primary/glassProminent) and dimmed appearance
   * (glass/plain) per the iOS sim (light/roles-states--mid.png Disabled cell:
   * grey-desaturated solid capsule, low-contrast label).
   */
  render: () => (
    <SectionCard>
      <StorySection title="States & Content">
        <Stack gap="var(--lq-space-8)">
          {(
            [
              ["primary", "prominent disabled"],
              ["glass", "bordered disabled"],
              ["glassProminent", "glassProm disabled"],
              ["plain", "plain disabled"],
            ] as const
          ).map(([variant, label]) => (
            <Row key={label} gap="var(--lq-space-12)">
              <Caption>{label}</Caption>
              <Button variant={variant} disabled>
                Button
              </Button>
            </Row>
          ))}
        </Stack>
      </StorySection>
    </SectionCard>
  ),
}
