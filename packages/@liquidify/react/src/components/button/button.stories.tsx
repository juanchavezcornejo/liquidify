import type { Meta, StoryObj } from "@storybook/react"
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
    size: { control: "select", options: ["sm", "md", "lg"] },
    disabled: { control: "boolean" },
    loading: { control: "boolean" },
  },
} satisfies Meta<typeof Button>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 32,
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      {/* Variants */}
      <section>
        <p
          style={{
            margin: "0 0 12px",
            fontSize: 12,
            fontWeight: 600,
            color: "rgba(60,60,67,0.6)",
            textTransform: "uppercase",
            letterSpacing: "0.06em",
          }}
        >
          Variants
        </p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          {(["primary", "secondary", "tinted", "destructive", "plain"] as const).map((variant) => (
            <Button key={variant} {...args} variant={variant}>
              {variant.charAt(0).toUpperCase() + variant.slice(1)}
            </Button>
          ))}
        </div>
      </section>

      {/* Sizes */}
      <section>
        <p
          style={{
            margin: "0 0 12px",
            fontSize: 12,
            fontWeight: 600,
            color: "rgba(60,60,67,0.6)",
            textTransform: "uppercase",
            letterSpacing: "0.06em",
          }}
        >
          Sizes
        </p>
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          {(["sm", "md", "lg"] as const).map((size) => (
            <Button key={size} {...args} size={size}>
              {size.toUpperCase()}
            </Button>
          ))}
        </div>
      </section>

      {/* Edge states */}
      <section>
        <p
          style={{
            margin: "0 0 12px",
            fontSize: 12,
            fontWeight: 600,
            color: "rgba(60,60,67,0.6)",
            textTransform: "uppercase",
            letterSpacing: "0.06em",
          }}
        >
          States
        </p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <Button {...args} disabled>
            Disabled
          </Button>
          <Button {...args} loading>
            Loading
          </Button>
        </div>
      </section>
    </div>
  ),
}
