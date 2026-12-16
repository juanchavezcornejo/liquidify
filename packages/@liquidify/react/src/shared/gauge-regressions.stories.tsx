"use client"
import { IncreaseContrast } from "@liquidify/glass"
import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Gauge } from "../components/gauge/gauge"

const Fixture = (): React.ReactElement => {
  const [value, setValue] = useState(0.68)
  const [contrast, setContrast] = useState(false)
  return (
    <main className="gauge-regression-fixture">
      <style>{`.gauge-regression-fixture{padding:1rem;box-sizing:border-box;max-inline-size:100%}.gauge-regression-fixture section{margin-block:1rem}.gauge-regression-fixture h2{font-size:1rem}.gauge-regression-fixture button{margin:.25rem}`}</style>
      <button type="button" onClick={() => setValue(value === 0.68 ? 0.2 : 0.68)}>
        Update gauge
      </button>
      <button type="button" onClick={() => setContrast(!contrast)}>
        Toggle gauge contrast
      </button>
      <IncreaseContrast level={contrast ? "on" : "auto"}>
        {(["linearCapacity", "accessoryCircularCapacity", "accessoryLinear", "accessoryCircular"] as const).map(
          (variant) => (
            <section key={variant} data-case={variant}>
              <h2>{variant}</h2>
              <Gauge
                aria-valuetext={`${Math.round(value * 100)}%`}
                variant={variant}
                label="Battery"
                value={value}
                currentValueLabel={`${Math.round(value * 100)}%`}
                tint="blue"
                minimumValueLabel="Empty"
                maximumValueLabel="Full"
              />
            </section>
          ),
        )}
        <section data-case="expanded">
          <Gauge
            aria-valuetext={String(value)}
            variant="accessoryCircularCapacity"
            label="Verbleibende Speicherkapazität"
            value={value}
          />
        </section>
        <section data-case="expanded-bounds">
          <Gauge
            aria-valuetext={"68%"}
            variant="accessoryCircular"
            label="Capacity"
            value={value}
            currentValueLabel="68%"
            minimumValueLabel="Minimum available capacity"
            maximumValueLabel="Maximum available capacity"
          />
        </section>
      </IncreaseContrast>
    </main>
  )
}
export default { title: "Regression/Gauge", component: Fixture, parameters: { labScrollable: true } } satisfies Meta<
  typeof Fixture
>
export const Audit: StoryObj<typeof Fixture> = { render: () => <Fixture /> }
