import type { Meta, StoryObj } from "@storybook/react"
import { ReadingLibrary } from "../layouts/ReadingLibrary"

const meta: Meta<typeof ReadingLibrary> = {
  title: "Templates/Adaptive app layout",
  component: ReadingLibrary,
  parameters: { layout: "fullscreen" },
  args: { visualDebug: false, sidebarTitle: "Library", separation: "regular", gap: "compact" },
  decorators: [
    (Story) => (
      <div style={{ position: "fixed", inset: 0 }}>
        <Story />
      </div>
    ),
  ],
  argTypes: {
    bothBars: { table: { disable: true }, control: false },
    scrollBehavior: { control: "inline-radio", options: ["minimize", "hide", "pinned"] },
    separation: { control: "inline-radio", options: ["compact", "regular", "spacious"] },
    gap: { control: "inline-radio", options: ["compact", "regular", "spacious"] },
  },
}
export default meta
type Story = StoryObj<typeof meta>

export const Adaptive: Story = {
  args: {
    scrollBehavior: "minimize",
    visualDebug: false,
    gap: "regular",
  },
}
export const Immersive: Story = { args: { scrollBehavior: "hide" } }
export const AlwaysVisible: Story = { args: { scrollBehavior: "pinned" } }
export const VisualDebug: Story = { args: { visualDebug: true } }
export const WithoutSidebarTitle: Story = { args: { sidebarTitle: "" } }
export const CompactSeparation: Story = { args: { separation: "compact", visualDebug: true } }
export const SpaciousSeparation: Story = { args: { separation: "spacious", visualDebug: true } }
export const SpaciousGap: Story = { args: { gap: "spacious" } }
export const BothBars: Story = {
  name: "Both bars with sidebar",
  args: {
    bothBars: true,
    showSidebar: true,
    scrollBehavior: "minimize",
    gap: "regular",
  },
}
export const BothBarsWithoutSidebar: Story = {
  args: { ...BothBars.args, showSidebar: false },
}
