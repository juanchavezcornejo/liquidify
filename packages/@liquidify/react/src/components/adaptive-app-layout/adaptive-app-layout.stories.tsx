import type { Meta, StoryObj } from "@storybook/react"
import { StoryBlock } from "../../story-kit"
import { AdaptiveAppLayout } from "./adaptive-app-layout"

const meta = {
  title: "Presentational/AdaptiveAppLayout",
  component: AdaptiveAppLayout,
  args: { children: <p>Application content</p> },
} satisfies Meta<typeof AdaptiveAppLayout>
export default meta
export const Default: StoryObj<typeof meta> = {
  render: (args) => (
    <StoryBlock title="Content" details="Compose caller-owned controls using the public layout API.">
      <AdaptiveAppLayout {...args} />
    </StoryBlock>
  ),
}
