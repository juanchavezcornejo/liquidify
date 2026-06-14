import { Theme } from "@liquidify/glass"
import type { Meta, StoryObj } from "@storybook/react"
import { LIQUID_TINTS } from "../../liquid-component-props"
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
    size: { control: "select", options: ["small", "regular"] },
    tint: { control: "select", options: LIQUID_TINTS },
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

      <StorySection title="Sizes">
        {(["small", "regular"] as const).map((size) => (
          <Row key={size} gap="var(--lq-space-8)">
            <Slider aria-label={`${size} slider`} size={size} defaultValue={0.5} />
          </Row>
        ))}
      </StorySection>

      <StorySection title="Tint palette">
        {LIQUID_TINTS.map((tint) => (
          <Slider key={tint} aria-label={`${tint} fill`} tint={tint} defaultValue={0.6} />
        ))}
      </StorySection>

      <StorySection title="States & Content">
        <Row gap="var(--lq-space-12)">
          <Slider aria-label="Minimum" defaultValue={0} />
          <Slider aria-label="Midpoint" defaultValue={0.5} />
          <Slider aria-label="Maximum" defaultValue={1} />
        </Row>
      </StorySection>

      <StorySection title="Content">
        <Stack gap="var(--lq-space-8)">
          <Caption>
            A live slider — press and drag to see the magnifier spring: the thumb grows into a translucent glass lens
            that follows the pointer 1:1, the blue fill tracks it in lockstep, and the lens contracts back opaque on
            release.
          </Caption>
          <Slider aria-label="Interactive slider" defaultValue={0.55} />
        </Stack>
      </StorySection>

      <StorySection title="Layout">
        <Row gap="var(--lq-space-12)">
          <Caption>Volume</Caption>
          <Slider aria-label="Volume" defaultValue={0.7} />
        </Row>
      </StorySection>
    </Stack>
  ),
}
