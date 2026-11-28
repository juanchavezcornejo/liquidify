"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { SegmentedControl } from "../components/segmented-control/segmented-control"

const options = ["day", "week", "month"] as const
const segments = (removed = false) =>
  options
    .filter((value) => !removed || value !== "week")
    .map((value) => (
      <SegmentedControl.Item key={value} value={value}>
        {value}
      </SegmentedControl.Item>
    ))
const meta = {
  title: "Regression/SegmentedControl",
  component: SegmentedControl,
  args: { "aria-label": "Period", children: segments() },
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof SegmentedControl>
export default meta

function PointerAndFormsFixture() {
  const [controlled, setControlled] = useState(false)
  const [preventReset, setPreventReset] = useState(false)
  const [disabled, setDisabled] = useState(false)
  const [mounted, setMounted] = useState(true)
  const [invalidSeed, setInvalidSeed] = useState(false)
  const [removed, setRemoved] = useState(false)
  const [resetParent, setResetParent] = useState(false)
  const [value, setValue] = useState("week")
  const [events, setEvents] = useState<string[]>([])
  return (
    <main style={{ padding: 16, maxWidth: 900, margin: "auto" }}>
      <h1>SegmentedControl regressions</h1>
      <label>
        <input
          type="checkbox"
          checked={controlled}
          onChange={(e) => {
            setControlled(e.target.checked)
            setValue("week")
            setEvents([])
          }}
        />
        Controlled fixture
      </label>
      <label>
        <input type="checkbox" checked={preventReset} onChange={(e) => setPreventReset(e.target.checked)} />
        Cancel reset
      </label>
      {(
        [
          ["Disable control", disabled, setDisabled],
          ["Mount control", mounted, setMounted],
          ["Invalid seed", invalidSeed, setInvalidSeed],
          ["Remove seed", removed, setRemoved],
          ["Parent day on reset", resetParent, setResetParent],
        ] as const
      ).map(([label, checked, set]) => (
        <label key={label}>
          <input type="checkbox" checked={checked} onChange={(e) => set(e.target.checked)} />
          {label}
        </label>
      ))}
      <button type="button" onClick={() => setValue("month")}>
        Parent month
      </button>
      <form
        onReset={(e) => {
          if (preventReset) e.preventDefault()
          if (resetParent) setValue("day")
        }}
        onSubmit={(e) => e.preventDefault()}
      >
        {mounted && (
          <SegmentedControl
            key={`${controlled}-${invalidSeed}`}
            disabled={disabled}
            aria-label="Period"
            defaultValue={invalidSeed ? "absent" : "week"}
            {...(controlled ? { value } : {})}
            onChange={(next) => {
              setValue(next)
              setEvents((previous) => [...previous, next])
            }}
          >
            {segments(removed)}
          </SegmentedControl>
        )}
        <button type="reset">Reset period</button>
        <button type="button" onClick={(e) => e.currentTarget.form?.reset()}>
          Reset through API
        </button>
      </form>
      <output aria-label="Changes">{events.join(",")}</output>
      <output aria-label="Parent value">{value}</output>
    </main>
  )
}
export const PointerAndForms: StoryObj<typeof meta> = { render: () => <PointerAndFormsFixture /> }
function ReflowFixture({ short = false }: { short?: boolean }) {
  return (
    <main style={{ padding: 16, boxSizing: "border-box", width: "100%", minWidth: 0 }}>
      <h1>Expanded segment labels</h1>
      {(["fill", "fit"] as const).flatMap((distribution) =>
        (["mini", "small", "regular", "large", "xlarge"] as const).map((size) => (
          <section key={`${distribution}-${size}`} style={{ marginBlock: 16, minWidth: 0 }}>
            <h2>
              {distribution} · {size}
            </h2>
            <SegmentedControl
              aria-label={`Reflow ${distribution} ${size}`}
              distribution={distribution}
              size={size}
              defaultValue="week"
            >
              <SegmentedControl.Item value="day">{short ? "Day" : "Tagesübersicht"}</SegmentedControl.Item>
              <SegmentedControl.Item value="week">{short ? "Week" : "Wochenübersicht"}</SegmentedControl.Item>
              <SegmentedControl.Item value="month">{short ? "Month" : "Monatsübersicht"}</SegmentedControl.Item>
            </SegmentedControl>
          </section>
        )),
      )}
    </main>
  )
}
export const Reflow: StoryObj<typeof meta> = { render: () => <ReflowFixture /> }
export const ShortLabels: StoryObj<typeof meta> = { render: () => <ReflowFixture short /> }
