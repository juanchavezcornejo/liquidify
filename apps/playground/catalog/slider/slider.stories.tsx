"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import BrightnessForm from "./brightness-form"
import BrightnessFormSource from "./brightness-form.tsx?raw"
import Volume from "./default"
import VolumeSource from "./default.tsx?raw"
import MapDetail from "./labeled-bounds"
import MapDetailSource from "./labeled-bounds.tsx?raw"
import TextScale from "./stepped-values"
import TextScaleSource from "./stepped-values.tsx?raw"

const guide = "https://liquidify.dev/en/docs/building-blocks/components/slider"

const meta = {
  id: "controls-slider",
  title: "Components/Forms & inputs/Slider",
  component: Volume,
} satisfies Meta<typeof Volume>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  name: "Default",
  args: { tint: "blue", disabled: false },
  argTypes: {
    tint: { control: "select", options: ["blue", "orange", "green", "purple"] },
    disabled: { control: "boolean" },
  },
  render: (args) => (
    <CatalogExample
      source={VolumeSource}
      guide={guide}
      prompt="Focus Playback volume and press Arrow Up. The readout moves from 50% to 55%."
    >
      <Volume {...args} />
    </CatalogExample>
  ),
}

export const LabeledBounds: Story = {
  name: "Labeled bounds",
  parameters: { controls: { disable: true } },
  render: () => (
    <CatalogExample
      source={MapDetailSource}
      guide={guide}
      prompt="Focus Map detail and press End. The readout reaches Level 5 of 5 beside the High end of the range."
    >
      <MapDetail />
    </CatalogExample>
  ),
}

export const SteppedValues: Story = {
  name: "Stepped values",
  parameters: { controls: { disable: true } },
  render: () => (
    <CatalogExample
      source={TextScaleSource}
      guide={guide}
      prompt="Focus Text scale and press Arrow Up. The readout changes to 125% and the sample text grows."
    >
      <TextScale />
    </CatalogExample>
  ),
}

export const FormExample: Story = {
  name: "Form submission and reset",
  parameters: { controls: { disable: true } },
  render: () => (
    <CatalogExample
      source={BrightnessFormSource}
      guide={guide}
      prompt="Raise Brightness by one step and save. Reset returns the current value to 50% while the saved result stays at 55%."
    >
      <BrightnessForm />
    </CatalogExample>
  ),
}
