import type { Meta, StoryObj } from "@storybook/react"

const Boot = () => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      height: "100vh",
      fontFamily: "system-ui, sans-serif",
      color: "var(--lq-text-primary, #1c1c1e)",
      background: "var(--lq-surface-primary, #f2f2f7)",
    }}
  >
    <div style={{ textAlign: "center" }}>
      <h1 style={{ fontSize: "2rem", margin: 0, fontWeight: 600 }}>
        @liquidify/react
      </h1>
      <p style={{ margin: "0.5rem 0 0", opacity: 0.6 }}>
        Liquid Glass · Storybook
      </p>
    </div>
  </div>
)

const meta = {
  title: "Boot",
  component: Boot,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof Boot>

export default meta

export const Default: StoryObj<typeof Boot> = {}
