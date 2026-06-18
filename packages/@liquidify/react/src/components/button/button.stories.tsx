import type { Meta, StoryObj } from "@storybook/react"
import { LIQUID_COLORS } from "../../liquid-component-props"
import { Caption, Grid, Row, SectionCard, Stack, StorySection } from "../../story-kit"
import { Button } from "./button"

const meta = {
  title: "Controls/Button",
  component: Button,
  args: { children: "Continue" },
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
    // (glass/bordered) refract actual content rather than a checkerboard.
    <Stack>
      <SectionCard>
        {/* Row-label layout matching iOS DemoSection rows: each variant gets its
            own row with a leading label — automatic/plain/bordered/prominent/
            borderless/glass/glassProm — not a horizontal wrapping pill grid.
            Ref: light/styles--top.png — vertical stack, label left, button right. */}
        <StorySection title="Styles">
          <Stack gap="var(--lq-space-8)">
            {(
              [
                ["primary", "Prominent"],
                ["glass", "Bordered"],
                ["secondary", "Bordered (plain bg)"],
                ["tinted", "Tinted"],
                ["plain", "Plain"],
                ["destructive", "Destructive"],
                ["glassProminent", "Glass Prom"],
              ] as const
            ).map(([variant, label]) => (
              <Row key={variant} gap="var(--lq-space-12)">
                <Button {...args} variant={variant}>
                  {label}
                </Button>
                <Caption>{label}</Caption>
              </Row>
            ))}
          </Stack>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="Sizes">
          {/* Use glass/bordered style for Sizes so the section mirrors the iOS
              demo Sizes section which renders bordered (frosted-glass) capsules
              for each size. Ref: light/states-tint--lower.png Sizes column. */}
          {(["small", "regular", "large"] as const).map((size) => (
            <Button key={size} {...args} variant="glass" size={size}>
              {size.charAt(0).toUpperCase() + size.slice(1)}
            </Button>
          ))}
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="Roles">
          {/* Default, Delete (destructive), Cancel (plain/bordered) — mirrors
              the iOS Roles section. Ref: light/states-tint--lower.png, dark/roles-states--mid.png. */}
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
          {/* Enabled, Disabled, Icon only — matches the iOS demo-app States &
              content row exactly (Enabled / Disabled / Icon only).
              Ref: light/states-tint--lower.png, dark/tint--bottom.png States
              & content. Note: Loading is an implementation detail that does not
              appear in the sim's States & content section. */}
          <Button {...args} variant="primary">
            Enabled
          </Button>
          <Button {...args} variant="primary" disabled>
            Disabled
          </Button>
          <Button {...args} variant="primary">
            {/* Leading star glyph via Unicode to simulate Label(_, systemImage: "star.fill") */}★ Icon
          </Button>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="Tint palette">
          {/* 13 system tints applied to the glassProminent (solid-tint) variant in a grid.
              Ref: light/tint--bottom.png, dark/tint--bottom.png Tint palette section. */}
          {/* 3-column adaptive grid matching the iOS TintSweep minWidth layout
              (ref: light/tint--bottom.png — 3-column grid per row). */}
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
   * All-controls story renders every axis visible in the iOS sim in a
   * multi-row layout matching the five-section structure:
   * Styles / Sizes / Roles / States & Content / Tint palette.
   * Ref: light/styles--top.png + light/states-tint--lower.png.
   */
  render: (args) => (
    <Stack>
      <SectionCard>
        <StorySection title="Styles">
          <Stack gap="var(--lq-space-8)">
            {(
              [
                ["primary", "Prominent"],
                ["glass", "Bordered"],
                ["secondary", "Bordered (plain bg)"],
                ["tinted", "Tinted"],
                ["plain", "Plain"],
                ["destructive", "Destructive"],
                ["glassProminent", "Glass Prom"],
              ] as const
            ).map(([variant, label]) => (
              <Row key={variant} gap="var(--lq-space-12)">
                <Button {...args} variant={variant}>
                  {label}
                </Button>
                <Caption>{label}</Caption>
              </Row>
            ))}
          </Stack>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="Sizes">
          {(["small", "regular", "large"] as const).map((size) => (
            <Button key={size} {...args} variant="glass" size={size}>
              {size.charAt(0).toUpperCase() + size.slice(1)}
            </Button>
          ))}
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
          <Button {...args} variant="primary">
            Enabled
          </Button>
          <Button {...args} variant="primary" disabled>
            Disabled
          </Button>
          <Button {...args} variant="primary">
            ★ Icon
          </Button>
        </StorySection>
      </SectionCard>

      <SectionCard>
        <StorySection title="Tint palette">
          {/* 3-column adaptive grid matching the iOS TintSweep minWidth layout
              (ref: light/tint--bottom.png — 3-column grid per row). */}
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
