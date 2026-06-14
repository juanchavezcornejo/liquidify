import type { Meta, StoryObj } from "@storybook/react"
import { StorySection } from "../../story-kit"
import { Toggle } from "./toggle"

// SCAFFOLD STUB — the full catalog page (States, Sizes, Tint palette, Layout)
// lands in the stories+e2e commit once the implementation is green.
const meta = {
  title: "Controls/Toggle",
  component: Toggle,
  args: { "aria-label": "Setting" },
} satisfies Meta<typeof Toggle>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <StorySection title="States & Content">
      <Toggle aria-label="Off" />
    </StorySection>
  ),
}
