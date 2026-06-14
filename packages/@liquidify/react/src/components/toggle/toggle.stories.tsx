import { Theme } from "@liquidify/glass"
import type { Meta, StoryObj } from "@storybook/react"
import { LIQUID_TINTS } from "../../liquid-component-props"
import { Caption, Row, Stack, StorySection } from "../../story-kit"
import { Toggle } from "./toggle"

const meta = {
  title: "Controls/Toggle",
  component: Toggle,
  args: { "aria-label": "Setting" },
  argTypes: {
    checked: { control: "boolean" },
    defaultChecked: { control: "boolean" },
    disabled: { control: "boolean" },
    size: { control: "select", options: ["small", "regular"] },
    tint: { control: "select", options: LIQUID_TINTS },
  },
} satisfies Meta<typeof Toggle>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    // No wrapper styling: the page renders Toggles 1:1 with the engine; layout
    // and prose come only from the sanctioned story-kit primitives (ADR-0020).
    <Stack>
      <StorySection title="States & Content">
        <Toggle aria-label="Off" />
        <Toggle aria-label="On" defaultChecked />
        <Toggle aria-label="Disabled off" disabled />
        <Toggle aria-label="Disabled on" disabled defaultChecked />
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
          <Toggle aria-label="Dark off" />
          <Toggle aria-label="Dark on" defaultChecked />
          <Toggle aria-label="Dark disabled off" disabled />
          <Toggle aria-label="Dark disabled on" disabled defaultChecked />
        </StorySection>
      </Theme>

      <StorySection title="Content">
        <Stack gap="var(--lq-space-8)">
          <Caption>
            A live switch — flip it to see the flood / slide / contract spring: the thumb floods to a circular glass
            lens, slides to the far side, and contracts back opaque as the accent fill follows.
          </Caption>
          <Toggle aria-label="Interactive switch" defaultChecked />
        </Stack>
      </StorySection>

      <StorySection title="Sizes">
        {(["small", "regular"] as const).map((size) => (
          <Row key={size} gap="var(--lq-space-8)">
            <Toggle aria-label={`${size} off`} size={size} />
            <Toggle aria-label={`${size} on`} size={size} defaultChecked />
          </Row>
        ))}
      </StorySection>

      <StorySection title="Tint palette">
        {LIQUID_TINTS.map((tint) => (
          <Toggle key={tint} aria-label={`${tint} on`} tint={tint} defaultChecked />
        ))}
      </StorySection>

      <StorySection title="Layout">
        <Row gap="var(--lq-space-12)">
          <Caption>Wi-Fi</Caption>
          <Toggle aria-label="Wi-Fi" defaultChecked />
        </Row>
      </StorySection>
    </Stack>
  ),
}
