"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import ButtonAppearances from "./appearances"
import ButtonAppearancesSource from "./appearances.tsx?raw"
import ReadingList from "./default"
import ReadingListSource from "./default.tsx?raw"
import TaskList from "./icons"
import TaskListSource from "./icons.tsx?raw"
import ReadingNotes from "./native-anchor"
import ReadingNotesSource from "./native-anchor.tsx?raw"
import DraftActions from "./roles"
import DraftActionsSource from "./roles.tsx?raw"
import SaveTitleExample from "./save-title"
import SaveTitleExampleSource from "./save-title.tsx?raw"
import ButtonSizes from "./sizes"
import ButtonSizesSource from "./sizes.tsx?raw"

const guide = "https://liquidify.dev/en/docs/building-blocks/components/button"

const meta = {
  id: "controls-button",
  title: "Components/Actions & menus/Button",
  component: ReadingList,
} satisfies Meta<typeof ReadingList>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  name: "Default",
  args: { variant: "borderedProminent", size: "regular", disabled: false },
  argTypes: {
    variant: {
      control: "select",
      options: [
        "automatic",
        "plain",
        "bordered",
        "borderedProminent",
        "borderless",
        "glass",
        "glassProminent",
        "translucent",
      ],
    },
    size: { control: "select", options: ["small", "regular", "large"] },
    disabled: { control: "boolean" },
  },
  render: (args) => (
    <CatalogExample
      source={ReadingListSource}
      guide={guide}
      prompt="Choose Save to reading list. The status changes to Article saved. Choose Remove from reading list to undo it."
    >
      <ReadingList {...args} />
    </CatalogExample>
  ),
}

export const Appearances: Story = {
  name: "Appearances",
  parameters: { controls: { disable: true } },
  render: () => (
    <CatalogExample
      source={ButtonAppearancesSource}
      guide={guide}
      prompt="Compare the labeled buttons to see how the fill, border, and glass treatments change."
    >
      <ButtonAppearances />
    </CatalogExample>
  ),
}

export const Sizes: Story = {
  name: "Sizes",
  parameters: { controls: { disable: true } },
  render: () => (
    <CatalogExample
      source={ButtonSizesSource}
      guide={guide}
      prompt="Compare small, regular, and large to see the change in label size and button height."
    >
      <ButtonSizes />
    </CatalogExample>
  ),
}

export const ActionRoles: Story = {
  name: "Action roles",
  parameters: { controls: { disable: true } },
  render: () => (
    <CatalogExample
      source={DraftActionsSource}
      guide={guide}
      prompt="Delete the draft. The destructive action becomes unavailable and Undo deletion restores the draft."
    >
      <DraftActions />
    </CatalogExample>
  ),
}

export const Icons: Story = {
  name: "Labeled and icon-only actions",
  parameters: { controls: { disable: true } },
  render: () => (
    <CatalogExample
      source={TaskListSource}
      guide={guide}
      prompt="Choose the list icon to show task details. Then mark the review complete."
    >
      <TaskList />
    </CatalogExample>
  ),
}

export const SaveTitle: Story = {
  name: "Loading and submission",
  parameters: { controls: { disable: true } },
  render: () => (
    <CatalogExample
      source={SaveTitleExampleSource}
      guide={guide}
      prompt="Enter a study title and choose Save title. Watch the loading state, then read the saved title."
    >
      <SaveTitleExample />
    </CatalogExample>
  ),
}

export const NativeAnchor: Story = {
  name: "Native anchor",
  parameters: { controls: { disable: true } },
  render: () => (
    <CatalogExample
      source={ReadingNotesSource}
      guide={guide}
      prompt="Focus Read field notes and press Enter. Focus moves to the Field notes section."
    >
      <ReadingNotes />
    </CatalogExample>
  ),
}
