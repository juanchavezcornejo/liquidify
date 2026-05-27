/**
 * Button stories — Storybook step 07 (LQ-418).
 *
 * Three stories minimum: a default, a fully controllable matrix, and an
 * edge-case view (disabled + loading). These feed the step-09 visual review
 * and the Playwright screenshot baselines (LQ-419).
 */
import type { Meta, StoryObj } from "@storybook/react"
import { Button } from "./button"

const meta = {
  title: "Components/Button",
  component: Button,
  args: { children: "Continue" },
  argTypes: {
    variant: {
      control: "select",
      options: ["primary", "secondary", "tinted", "destructive", "plain"],
    },
    size: { control: "select", options: ["sm", "md", "lg"] },
    disabled: { control: "boolean" },
    loading: { control: "boolean" },
  },
} satisfies Meta<typeof Button>

export default meta

type Story = StoryObj<typeof meta>

/** The resting primary button at the default `md` size. */
export const Default: Story = {}

/** Every prop surfaced as a control for manual exploration. */
export const AllPropsControlled: Story = {
  args: {
    variant: "primary",
    size: "md",
    disabled: false,
    loading: false,
    children: "Continue",
  },
}

/** Edge states rendered side by side: disabled and loading. */
export const DisabledAndLoading: Story = {
  render: (args) => (
    <div style={{ display: "flex", gap: "var(--lq-space-16)" }}>
      <Button {...args} disabled>
        Disabled
      </Button>
      <Button {...args} loading>
        Loading
      </Button>
    </div>
  ),
}
