import type { Meta, StoryObj } from "@storybook/react"
import { StorySection } from "../../story-kit"
import { Button } from "./button"

const meta = {
  title: "Controls/Button",
  component: Button,
  args: { children: "Continue" },
  argTypes: {
    variant: {
      control: "select",
      options: ["primary", "secondary", "tinted", "destructive", "plain"],
    },
    size: { control: "select", options: ["small", "regular", "large"] },
    disabled: { control: "boolean" },
    loading: { control: "boolean" },
  },
} satisfies Meta<typeof Button>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => (
    // No wrapper styling: the story renders the Button 1:1 with the engine, so
    // the label inherits --lq-font-family-sans (not a story-local system font),
    // and layout comes only from the sanctioned StorySection primitive.
    <>
      <StorySection title="Styles">
        {(["primary", "secondary", "tinted", "destructive", "plain"] as const).map((variant) => (
          <Button key={variant} {...args} variant={variant}>
            {variant.charAt(0).toUpperCase() + variant.slice(1)}
          </Button>
        ))}
      </StorySection>

      <StorySection title="Sizes">
        {(["small", "regular", "large"] as const).map((size) => (
          <Button key={size} {...args} size={size}>
            {size.charAt(0).toUpperCase() + size.slice(1)}
          </Button>
        ))}
      </StorySection>

      <StorySection title="States & Content">
        <Button {...args} disabled>
          Disabled
        </Button>
        <Button {...args} loading>
          Loading
        </Button>
      </StorySection>
    </>
  ),
}
