import type { Meta, StoryObj } from "@storybook/react"
import { StoryBlock } from "../../story-kit"
import { Button } from "../button/button"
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

function controls(disabled: boolean) {
  return (
    <AdaptiveAppLayout
      title="Workspace"
      sidebar={<p>Projects</p>}
      sidebarToggle={<Button disabled={disabled}>Workspace</Button>}
      topBar={{ end: <Button disabled={disabled}>Save</Button> }}
      bottomBar={{ start: <Button disabled={disabled}>Back</Button> }}
    >
      <h1>Application content</h1>
      <p>The application owns its controls and their disabled state.</p>
    </AdaptiveAppLayout>
  )
}

export const ComposedControls: StoryObj<typeof meta> = { render: () => controls(false) }
export const DisabledControls: StoryObj<typeof meta> = { render: () => controls(true) }
