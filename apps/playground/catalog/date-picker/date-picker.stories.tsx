"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { CatalogExample } from "../CatalogExample"
import BookingWindowExample from "./booking-window"
import BookingWindowExampleSource from "./booking-window.tsx?raw"
import DefaultExample from "./default"
import DefaultExampleSource from "./default.tsx?raw"

const meta = {
  id: "controls-datepicker",
  title: "Components/Forms & inputs/DatePicker",
  component: DefaultExample,
} satisfies Meta<typeof DefaultExample>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {
  name: "Default",
  args: { title: "Appointment date" },
  argTypes: { title: { control: "text" } },
  render: (args) => (
    <CatalogExample
      source={DefaultExampleSource}
      guide="https://liquidify.dev/en/docs/building-blocks/components/date-picker"
      prompt="Choose November 28 in the calendar. The appointment readout changes to Saturday, November 28, 2026."
    >
      <DefaultExample {...args} />
    </CatalogExample>
  ),
}

export const BookingWindow: Story = {
  name: "Booking window",
  parameters: { controls: { disable: true } },
  render: () => (
    <CatalogExample
      source={BookingWindowExampleSource}
      guide="https://liquidify.dev/en/docs/building-blocks/components/date-picker"
      prompt="Choose November 29. The visit readout changes and dates outside the booking window remain unavailable."
    >
      <BookingWindowExample />
    </CatalogExample>
  ),
}
