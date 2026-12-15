"use client"

import type { ContrastLevel, GlassMaterial } from "@liquidify/glass"
import { GlassPrimitive, IncreaseContrast, LiquidTokenProvider, Material, Theme } from "@liquidify/glass"
import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Button } from "../components/button/button"
import { Text } from "../components/text/text"

function GlassContrastScopes() {
  const [level, setLevel] = useState<"on" | "off">("on")
  return (
    <>
      <button type="button" onClick={() => setLevel(level === "on" ? "off" : "on")}>
        Toggle contrast
      </button>
      <GlassPrimitive data-testid="ambient">Ambient</GlassPrimitive>
      <IncreaseContrast level={level}>
        <Material default="clear">
          <Button variant="glass" aria-label="Glass action">
            Glass action
          </Button>
          <Button variant="bordered" aria-label="Bordered action">
            Bordered action
          </Button>
        </Material>
        <GlassPrimitive data-testid="outer">
          Outer
          <LiquidTokenProvider tokens={{ "--lq-color-label-secondary-light": "rgb(10, 20, 30)" }}>
            <IncreaseContrast level="off">
              <GlassPrimitive data-testid="custom-off">Customized inner off</GlassPrimitive>
            </IncreaseContrast>
          </LiquidTokenProvider>
          <IncreaseContrast level="off">
            <GlassPrimitive data-testid="inner-off">Inner off</GlassPrimitive>
          </IncreaseContrast>
          <IncreaseContrast level="auto">
            <GlassPrimitive data-testid="inner-auto">Inner auto</GlassPrimitive>
          </IncreaseContrast>
        </GlassPrimitive>
      </IncreaseContrast>
    </>
  )
}

const meta = {
  title: "Internal/Glass Contrast",
  component: GlassContrastScopes,
  parameters: { layout: "centered" },
} satisfies Meta<typeof GlassContrastScopes>
export default meta
type Story = StoryObj<typeof meta>
export const Scopes: Story = {}

function GlassContrastRecipe({
  scheme = "light",
  material = "regular",
  level = "auto",
}: {
  scheme?: "light" | "dark"
  material?: GlassMaterial
  level?: ContrastLevel
}) {
  return (
    <Theme type={scheme}>
      <Material default={material}>
        <IncreaseContrast level={level}>
          <GlassPrimitive className="lq-contrast-recipe" data-testid="recipe">
            <Text as="p" data-testid="primary">
              Primary content
            </Text>
            <Text as="p" color="secondary" data-testid="secondary">
              Secondary content
            </Text>
            <Button aria-label="Focus action" data-testid="control">
              Focus action
            </Button>
          </GlassPrimitive>
        </IncreaseContrast>
      </Material>
    </Theme>
  )
}

export const Recipe: StoryObj<typeof GlassContrastRecipe> = {
  args: { scheme: "light", material: "regular", level: "auto" },
  render: (args) => <GlassContrastRecipe {...args} />,
}
