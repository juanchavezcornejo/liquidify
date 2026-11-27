"use client"

import { GlassPrimitive, IncreaseContrast } from "@liquidify/glass"
import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Divider } from "../components/divider/divider"
import { Block } from "../story-kit"

const Rules = () => (
  <>
    <Divider />
    <Block vars={{ display: "flex", height: "var(--lq-hit-target-touch)", alignItems: "center" }}>
      <span>Left</span>
      <Divider orientation="vertical" />
      <span>Right</span>
    </Block>
  </>
)

const ContrastFixture = () => {
  const [contrast, setContrast] = useState<"on" | "off">("off")
  return (
    <main data-testid="divider-contrast">
      <h1>Divider contrast regression</h1>
      <section data-testid="divider-standalone">
        <h2>Standalone</h2>
        <Rules />
        <hr />
      </section>
      <GlassPrimitive as="section" material="regular" perf="low" data-testid="divider-glass">
        <h2>On glass</h2>
        <Rules />
      </GlassPrimitive>
      <IncreaseContrast level="off">
        <section data-testid="divider-off">
          <h2>Nested off</h2>
          <Rules />
        </section>
      </IncreaseContrast>
      <IncreaseContrast level="auto">
        <section data-testid="divider-auto">
          <h2>Nested auto</h2>
          <Rules />
        </section>
      </IncreaseContrast>
      <button type="button" onClick={() => setContrast(contrast === "on" ? "off" : "on")}>
        Toggle local contrast
      </button>
      <IncreaseContrast level={contrast}>
        <section data-testid="divider-dynamic">
          <h2>Dynamic provider</h2>
          <Rules />
        </section>
      </IncreaseContrast>
    </main>
  )
}

const meta = { title: "Internal/Divider contrast", component: ContrastFixture } satisfies Meta<typeof ContrastFixture>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {}
