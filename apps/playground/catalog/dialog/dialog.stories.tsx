"use client"

import type { DialogProps } from "@liquidify/react"
import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import DefaultExample from "./default"
import defaultSource from "./default?raw"
import DirectionalityExample from "./directionality"
import directionalitySource from "./directionality?raw"
import FormSubmissionExample from "./form-submission"
import formSubmissionSource from "./form-submission?raw"
import RestoreFocusExample from "./restore-focus"
import restoreFocusSource from "./restore-focus?raw"

type Args = Pick<DialogProps, "size">
const guide = "https://liquidify.dev/en/docs/building-blocks/components/dialog"

const meta = { id: "presentational-dialog", title: "Components/Overlays/Dialog" } satisfies Meta<Args>
export default meta
type Story = StoryObj<Args>

export const Default: Story = {
  name: "Default",
  args: { size: "small" },
  argTypes: { size: { control: "inline-radio", options: ["small", "regular", "large"] } },
  render: (args) => (
    <CatalogExample
      source={defaultSource}
      guide={guide}
      prompt="Open Delete draft and confirm Delete draft. The dialog closes and the status reads “Draft deleted.”"
    >
      <DefaultExample size={args.size} />
    </CatalogExample>
  ),
}

export const RestoreFocus: Story = {
  name: "Restore focus",
  render: () => (
    <CatalogExample
      source={restoreFocusSource}
      guide={guide}
      prompt="Open Review July invoice with the keyboard. Press Escape and verify focus returns to Review July invoice."
    >
      <RestoreFocusExample />
    </CatalogExample>
  ),
}

export const Directionality: Story = {
  name: "Reading direction",
  render: () => (
    <CatalogExample
      source={directionalitySource}
      guide={guide}
      prompt="Open تفاصيل المشروع and choose English. The dialog stays open and its title and reading direction switch to English."
    >
      <DirectionalityExample />
    </CatalogExample>
  ),
}

export const FormSubmission: Story = {
  name: "Form submission",
  render: () => (
    <CatalogExample
      source={formSubmissionSource}
      guide={guide}
      prompt="Enter Archive and choose Create project. Correct the inline error with a new name, then submit to see the created project."
    >
      <FormSubmissionExample />
    </CatalogExample>
  ),
}
