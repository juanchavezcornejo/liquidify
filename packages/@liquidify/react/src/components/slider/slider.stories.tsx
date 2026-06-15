import { Theme } from "@liquidify/glass"
import type { Meta, StoryObj } from "@storybook/react"
import { Icon } from "../../icon"
import { LIQUID_COLORS } from "../../liquid-component-props"
import { Caption, Row, Stack, StorySection } from "../../story-kit"
import { Slider } from "./slider"

const meta = {
  title: "Controls/Slider",
  component: Slider,
  args: { "aria-label": "Volume" },
  argTypes: {
    value: { control: "number" },
    defaultValue: { control: "number" },
    min: { control: "number" },
    max: { control: "number" },
    step: { control: "number" },
    disabled: { control: "boolean" },
    variant: { control: "select", options: ["plain", "stepped", "bounds"] },
    tint: { control: "select", options: LIQUID_COLORS },
  },
} satisfies Meta<typeof Slider>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    // No wrapper styling: the page renders Sliders 1:1 with the engine; layout
    // and prose come only from the sanctioned story-kit primitives (ADR-0020).
    <Stack>
      <StorySection title="States & Content">
        <Slider aria-label="Rest" defaultValue={0.4} />
        <Slider aria-label="Mid" defaultValue={0.55} />
        <Slider aria-label="Disabled" disabled defaultValue={0.6} />
      </StorySection>

      {/*
        Dark scheme: the engine resolves light/dark via <Theme>, which owns
        `color-scheme` for every `light-dark(...)` token — `emulateMedia` alone
        can't flip it. Nesting <Theme type="dark"> here overrides the global
        light decorator (innermost wins) so the catalog shows both schemes 1:1,
        matching the reference. No inline styling — provider wrapping only.
      */}
      <Theme type="dark">
        <StorySection title="States & Content">
          <Slider aria-label="Dark rest" defaultValue={0.4} />
          <Slider aria-label="Dark mid" defaultValue={0.55} />
          <Slider aria-label="Dark disabled" disabled defaultValue={0.6} />
        </StorySection>
      </Theme>

      <StorySection title="Styles">
        <Stack gap="var(--lq-space-12)">
          <Caption>plain — continuous, full-width track.</Caption>
          <Slider aria-label="Plain" variant="plain" defaultValue={0.5} />
          <Caption>stepped — snaps to step (here 0.1 across 0–1, ten steps).</Caption>
          <Slider aria-label="Stepped" variant="stepped" step={0.1} defaultValue={0.5} />
          <Caption>bounds — speaker glyphs flank a shortened track.</Caption>
          <Slider
            aria-label="Bounds"
            variant="bounds"
            defaultValue={0.5}
            minIcon={<Icon name="speaker" />}
            maxIcon={<Icon name="speaker.wave" />}
          />
        </Stack>
      </StorySection>

      <StorySection title="Tint palette">
        {LIQUID_COLORS.map((tint) => (
          <Slider key={tint} aria-label={`${tint} fill`} tint={tint} defaultValue={0.6} />
        ))}
      </StorySection>

      <StorySection title="Content">
        <Row gap="var(--lq-space-12)">
          <Slider aria-label="Minimum" defaultValue={0} />
          <Slider aria-label="Maximum" defaultValue={1} />
        </Row>
      </StorySection>
    </Stack>
  ),
}
