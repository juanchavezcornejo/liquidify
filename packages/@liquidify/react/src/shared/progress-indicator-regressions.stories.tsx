"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Panel } from "../components/panel/panel"
import { ProgressIndicator } from "../components/progress-indicator/progress-indicator"
import { Slider } from "../components/slider/slider"

const expanded = "Synchronisierung der ausgewählten Dateien mit dem persönlichen Cloudspeicher"

export function ProgressIndicatorRegressionFixture() {
  const [value, setValue] = useState<number | undefined>(undefined)
  const [slider, setSlider] = useState(0.3)
  return (
    <div data-testid="progress-fixture" style={{ width: "100%", maxWidth: 320, boxSizing: "border-box" }}>
      <button type="button" onClick={() => setValue(undefined)}>
        Unknown
      </button>
      <button type="button" onClick={() => setValue(0.6)}>
        60 percent
      </button>
      <button type="button" onClick={() => setValue(Number.NaN)}>
        Nonfinite
      </button>
      <Panel label="Progress regression fixture">
        <div data-testid="reflow-host" style={{ width: "100%" }}>
          <ProgressIndicator aria-label="Expanded" value={0.6}>
            {expanded}
          </ProgressIndicator>
          <ProgressIndicator aria-label="Break word" value={0.6} labelProps={{ wrap: "breakWord" }}>
            {expanded.repeat(2).replaceAll(" ", "")}
          </ProgressIndicator>
          <ProgressIndicator aria-label="Rich label" value={0.6}>
            <span>{expanded}</span>
          </ProgressIndicator>
          <ProgressIndicator aria-label="No wrap" value={0.6} labelProps={{ wrap: "nowrap" }}>
            60%
          </ProgressIndicator>
        </div>
        <ProgressIndicator aria-label="Dynamic linear" variant="linear" value={value}>
          Synchronizing
        </ProgressIndicator>
        <div dir="rtl">
          <ProgressIndicator aria-label="RTL linear" variant="linear">
            رفع الملفات
          </ProgressIndicator>
        </div>
        <ProgressIndicator aria-label="Neutral red spinner" tint="red" />
        <ProgressIndicator aria-label="Neutral blue spinner" tint="blue" />
        <Slider aria-label="Slider peer" value={slider} onChange={setSlider} />
      </Panel>
    </div>
  )
}

const meta = {
  title: "Controls/ProgressIndicator/Regressions",
  component: ProgressIndicatorRegressionFixture,
} satisfies Meta<typeof ProgressIndicatorRegressionFixture>
export default meta
export const Cases: StoryObj<typeof meta> = {}
