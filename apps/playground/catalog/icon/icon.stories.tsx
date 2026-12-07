"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import DefaultExample from "./basic"
import DefaultSource from "./basic.tsx?raw"
import FavoriteActionExample from "./favorite-control"
import FavoriteActionSource from "./favorite-control.tsx?raw"
import DirectionalityExample from "./reading-direction"
import DirectionalitySource from "./reading-direction.tsx?raw"
import SizesExample from "./sizes"
import SizesSource from "./sizes.tsx?raw"

const guide = "https://liquidify.dev/en/docs/building-blocks/components/icon"
const meta = {
  id: "presentational-icon",
  title: "Components/Content & data/Icon",
  component: DefaultExample,
  parameters: { controls: { disable: true } },
} satisfies Meta<typeof DefaultExample>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  name: "Default",
  args: { size: "regular" },
  argTypes: { size: { control: "select", options: ["regular", "small", "large"] } },
  parameters: { controls: { disable: false, include: ["size"] } },
  render: (args) => (
    <CatalogExample
      guide={guide}
      source={DefaultSource}
      prompt="Choose large in Controls. The bookmark grows while the article title keeps its size."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const Sizes: Story = {
  name: "Sizes",
  render: () => (
    <CatalogExample
      guide={guide}
      source={SizesSource}
      prompt="Compare the bookmark beside each size label. Each glyph keeps the same shape."
    >
      <SizesExample />
    </CatalogExample>
  ),
}

export const FavoriteAction: Story = {
  name: "Favorite action",
  render: () => (
    <CatalogExample
      guide={guide}
      source={FavoriteActionSource}
      prompt="Choose the bookmark button twice. The status alternates between In favorites and Outside favorites."
    >
      <FavoriteActionExample />
    </CatalogExample>
  ),
}

export const Directionality: Story = {
  name: "Reading direction",
  render: () => (
    <CatalogExample
      guide={guide}
      source={DirectionalitySource}
      prompt="Compare the English and Arabic rows. The dots move to the reading-start edge of the custom glyph."
    >
      <DirectionalityExample />
    </CatalogExample>
  ),
}
