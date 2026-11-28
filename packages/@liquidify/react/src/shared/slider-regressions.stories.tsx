"use client"

import { IncreaseContrast, LiquidTokenProvider } from "@liquidify/glass"
import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Slider } from "../components/slider/slider"

function Cases() {
  const [value, setValue] = useState(25)
  const [narrow, setNarrow] = useState(false)
  const [level, setLevel] = useState<"auto" | "on" | "off">("auto")
  return (
    <>
      <style>{`.slider-regression-host{width:216px}.slider-regression-host[data-narrow]{width:120px}`}</style>
      <button type="button" onClick={() => setNarrow(!narrow)}>
        Resize
      </button>
      <button type="button" onClick={() => setLevel("on")}>
        Increase contrast
      </button>
      <button type="button" onClick={() => setLevel("off")}>
        Normal contrast
      </button>
      <div className="slider-regression-host" data-testid="slider-host" data-narrow={narrow || undefined}>
        <Slider aria-label="Accepted" value={value} onChange={setValue} min={0} max={100} step={5} />
        <Slider aria-label="Rejected" value={25} onChange={() => {}} min={0} max={100} step={5} />
        <Slider aria-label="Coarse" defaultValue={25} min={0} max={100} step={25} />
        <Slider
          aria-label="Bounds"
          defaultValue={50}
          min={0}
          max={100}
          variant="bounds"
          minLabel="Low"
          maxLabel="High"
        />
        <div dir="rtl">
          <Slider aria-label="RTL" defaultValue={25} min={0} max={100} />
        </div>
      </div>
      <IncreaseContrast level={level}>
        <Slider aria-label="Contrast" defaultValue={0.5} />
        <IncreaseContrast level="off">
          <Slider aria-label="Nested normal" defaultValue={0.5} />
        </IncreaseContrast>
        <LiquidTokenProvider
          tokens={{
            "--lq-color-system-gray-3-ic-light": "rgb(45, 65, 85)",
            "--lq-color-system-gray-3-ic-dark": "rgb(185, 205, 225)",
          }}
        >
          <Slider aria-label="Custom contrast" defaultValue={0.5} />
        </LiquidTokenProvider>
      </IncreaseContrast>
    </>
  )
}
const meta = { title: "Internal/Slider regressions", component: Cases, tags: ["internal"] } satisfies Meta<typeof Cases>
export default meta
export const Values: StoryObj<typeof meta> = {}
