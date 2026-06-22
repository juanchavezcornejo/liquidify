import type { Meta, StoryObj } from "@storybook/react"
import { Icon } from "../../icon"
import { LIQUID_COLORS } from "../../liquid-component-props"
import { Caption, Grid, Row, SectionCard, Stack, StorySection } from "../../story-kit"
import { Button, type ButtonRole, type ButtonVariant } from "./button"

const meta = {
  title: "Controls/Button",
  component: Button,
  args: { children: "Button" },
  argTypes: {
    variant: {
      control: "select",
      options: ["automatic", "plain", "bordered", "borderedProminent", "borderless", "glass", "glassProminent"],
    },
    size: { control: "select", options: ["small", "regular", "large"] },
    disabled: { control: "boolean" },
    loading: { control: "boolean" },
  },
} satisfies Meta<typeof Button>

export default meta

type Story = StoryObj<typeof meta>

// Page structure mirrors ~/Projects/demo-app ButtonDemo.swift 1:1 — same
// sections, same example labels, same SwiftUI buttonStyle / role per example.
// Each tuple is [variant, rowLabel]; the rowLabel matches the SwiftUI demo's
// LabeledRow caption (the two diverge only where Apple abbreviates the caption:
// borderedProminent→"prominent", glassProminent→"glassProm").
const STYLES: readonly (readonly [ButtonVariant, string])[] = [
  ["automatic", "automatic"],
  ["plain", "plain"],
  ["bordered", "bordered"],
  ["borderedProminent", "prominent"],
  ["borderless", "borderless"],
  ["glass", "glass"],
  ["glassProminent", "glassProm"],
]

const SIZES = ["small", "regular", "large"] as const

// Roles section (SwiftUI: all three are .buttonStyle(.bordered), varying only
// role:). role flows from this typed const — not a JSX literal — so it stays a
// data-role styling hook with no aria-role lint false-positive.
const ROLES: readonly (readonly [string, ButtonRole | undefined])[] = [
  ["Default", undefined],
  ["Delete", "destructive"],
  ["Cancel", "cancel"],
]

const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)

const renderPage: Story["render"] = (args) => (
  // No wrapper styling: Buttons render 1:1 with the engine; layout + prose come
  // only from the sanctioned story-kit primitives (ADR-0020). SectionCard
  // supplies the glass-card background so refraction variants (bordered/glass)
  // refract real content rather than a transparent canvas.
  <Stack>
    {/* Styles — one row per SwiftUI buttonStyle (ButtonDemo "Styles" section),
        leading caption + the button, matching the sim row alignment in
        light/styles--top.png. */}
    <SectionCard>
      <StorySection title="Styles">
        <Stack gap="var(--lq-space-8)">
          {STYLES.map(([variant, label]) => (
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

    {/* Sizes — SwiftUI "Sizes (bordered)": Small · Regular · Large bordered
        capsules at stepped heights. Ref: light/styles--top.png. */}
    <SectionCard>
      <StorySection title="Sizes">
        <Stack gap="var(--lq-space-8)">
          {SIZES.map((size) => (
            <Row key={size} gap="var(--lq-space-12)">
              <Caption>{cap(size)}</Caption>
              <Button {...args} variant="bordered" size={size}>
                Button
              </Button>
            </Row>
          ))}
        </Stack>
      </StorySection>
    </SectionCard>

    {/* Roles — SwiftUI "Roles": Default / Delete / Cancel, all .bordered, role
        is the only axis. Delete = destructive (red label); Cancel = cancel
        (neutral). Ref: light/states-tint--lower.png Roles row. */}
    <SectionCard>
      <StorySection title="Roles">
        <Row>
          {ROLES.map(([label, role]) => (
            <Button key={label} {...args} variant="bordered" role={role}>
              {label}
            </Button>
          ))}
        </Row>
      </StorySection>
    </SectionCard>

    {/* States & Content — SwiftUI "States & content": .borderedProminent,
        Enabled / Disabled / Icon. Ref: light/states-tint--lower.png. */}
    <SectionCard>
      <StorySection title="States & Content">
        <Row>
          <Button {...args} variant="borderedProminent">
            Enabled
          </Button>
          <Button {...args} variant="borderedProminent" disabled>
            Disabled
          </Button>
          <Button {...args} variant="borderedProminent">
            {/* Leading star glyph stands in for SwiftUI Label(_, systemImage: "star.fill") */}★ Icon
          </Button>
        </Row>
      </StorySection>
    </SectionCard>

    {/* Tint palette — SwiftUI "Tint palette (prominent)": .borderedProminent +
        .tint(color) across the 13 system colours in an adaptive grid, each
        button labelled "Button" (the fill colour is the differentiator).
        Ref: light/tint--bottom.png. */}
    <SectionCard>
      <StorySection title="Tint palette">
        <Grid cols={3} gap="var(--lq-space-12)">
          {LIQUID_COLORS.map((tint) => (
            <Button key={tint} {...args} variant="borderedProminent" tint={tint}>
              Button
            </Button>
          ))}
        </Grid>
      </StorySection>
    </SectionCard>

    {/* Icons — leading / trailing / icon-only slots. The glyph inherits the
        label colour (currentColor) via PressableSurface, so it always matches
        its text. The third button is icon-only (no children) and takes its
        accessible name from aria-label. */}
    <SectionCard>
      <StorySection title="Icons">
        <Row>
          <Button variant="bordered" leadingIcon={<Icon name="checkmark" />}>
            Confirm
          </Button>
          <Button variant="bordered" trailingIcon={<Icon name="chevron-up-down" />}>
            Sort
          </Button>
          <Button variant="bordered" leadingIcon={<Icon name="list-bullet" />} aria-label="List" />
        </Row>
      </StorySection>
    </SectionCard>
  </Stack>
)

export const Default: Story = { render: renderPage }
