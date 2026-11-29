"use client"

import { GlassPrimitive, IncreaseContrast, LiquidTokenProvider } from "@liquidify/glass"
import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"

function GlassContrastScopes() {
  const [level, setLevel] = useState<"on" | "off">("on")
  return (
    <>
      <button type="button" onClick={() => setLevel(level === "on" ? "off" : "on")}>
        Toggle contrast
      </button>
      <GlassPrimitive data-testid="ambient">Ambient</GlassPrimitive>
      <IncreaseContrast level={level}>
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
