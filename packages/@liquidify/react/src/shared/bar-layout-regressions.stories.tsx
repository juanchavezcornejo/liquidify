"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { AppBar } from "../components/app-bar/app-bar"
import { BarLayout, type BarLayoutProps } from "../components/bar-layout/bar-layout"
import { Button } from "../components/button/button"
import { ExpandableBarRegion } from "../components/expandable-bar-region/expandable-bar-region"
import { MinimizableBarRegion } from "../components/minimizable-bar-region/minimizable-bar-region"
import { TextField } from "../components/text-field/text-field"

const meta = { title: "Internal/BarLayout regressions", component: BarLayout } satisfies Meta<typeof BarLayout>
export default meta

function LayoutRegressionFixture(args: BarLayoutProps) {
  const [hidden, setHidden] = useState(false)
  const [long, setLong] = useState(false)
  const [sides, setSides] = useState(true)
  const [mounted, setMounted] = useState(true)
  const [submissions, setSubmissions] = useState(0)
  const [label, setLabel] = useState("Back")
  const [gap, setGap] = useState(args.gap ?? "compact")
  const [direction, setDirection] = useState(args.dir ?? "ltr")
  const [grow, setGrow] = useState(args.shouldGrow ?? false)
  const [shrink, setShrink] = useState(args.shouldShrink ?? true)
  return (
    <section style={{ width: "100%", padding: 16, boxSizing: "border-box" }}>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          setSubmissions((count) => count + 1)
        }}
      >
        {mounted && (
          <BarLayout
            {...args}
            id="bar-regression"
            hidden={hidden}
            gap={gap}
            dir={direction}
            shouldGrow={grow}
            shouldShrink={shrink}
            start={
              sides ? (
                <button id="bar-back" type="button" style={{ width: long ? undefined : 54, whiteSpace: "nowrap" }}>
                  {long ? "Zur vorherigen Ansicht zurückkehren" : label}
                </button>
              ) : null
            }
            center={
              <input
                id="bar-draft"
                name="draft"
                aria-label="Retained draft"
                defaultValue="seed"
                style={{ width: 240, minWidth: 0 }}
              />
            }
            end={
              sides ? (
                <button id="bar-save" type="submit" style={{ width: 54 }}>
                  Save
                </button>
              ) : null
            }
          />
        )}
      </form>
      <p>
        Submissions: <output id="bar-submissions">{submissions}</output>
      </p>
      <button type="button" onClick={() => setHidden((value) => !value)}>
        Toggle hidden
      </button>
      <button type="button" onClick={() => setLong((value) => !value)}>
        Toggle long label
      </button>
      <button type="button" onClick={() => setSides((value) => !value)}>
        Toggle side slots
      </button>
      <button type="button" onClick={() => setLabel("عودة 123 Back")}>
        Use mixed label
      </button>
      <button type="button" onClick={() => setMounted((value) => !value)}>
        Toggle mounted
      </button>
      <label>
        Gap
        <select
          aria-label="Gap"
          value={gap}
          onChange={(event) => setGap(event.currentTarget.value as NonNullable<BarLayoutProps["gap"]>)}
        >
          <option value="compact">Compact</option>
          <option value="regular">Regular</option>
          <option value="spacious">Spacious</option>
        </select>
      </label>
      <label>
        Direction
        <select aria-label="Direction" value={direction} onChange={(event) => setDirection(event.currentTarget.value)}>
          <option value="ltr">LTR</option>
          <option value="rtl">RTL</option>
        </select>
      </label>
      <label>
        <input type="checkbox" checked={grow} onChange={(event) => setGrow(event.currentTarget.checked)} />
        Grow center
      </label>
      <label>
        <input type="checkbox" checked={shrink} onChange={(event) => setShrink(event.currentTarget.checked)} />
        Allow center shrink
      </label>
    </section>
  )
}

/** Native controls isolate placement, scrolling and form ownership from glass peers. */
export const LayoutRegression: StoryObj<typeof meta> = {
  render: (args) => <LayoutRegressionFixture {...args} />,
}

function ShellRegionFixture() {
  const [minimized, setMinimized] = useState(true)
  return (
    <>
      <div style={{ position: "relative", height: 200 }}>
        <AppBar
          placement="top"
          slots={{
            start: (
              <ExpandableBarRegion
                label="Actions"
                actionLabels={{ expand: "Open actions", close: "Close actions" }}
                items={[{ id: "action", content: <Button aria-label="Composed action">Action</Button> }]}
              />
            ),
            center: <TextField aria-label="Region draft" defaultValue="seed" />,
            end: (
              <MinimizableBarRegion
                minimized={minimized}
                onMinimizedChange={setMinimized}
                expandLabel="Restore tools"
                items={[{ id: "tool", content: <Button aria-label="Composed tool">Tool</Button> }]}
              />
            ),
          }}
        />
      </div>
      <Button aria-label="Toggle tools" onClick={() => setMinimized((value) => !value)}>
        Toggle tools
      </Button>
    </>
  )
}

/** AppBar owns the deliberate escape from ordinary side-slot scroll clipping. */
export const ShellRegions: StoryObj<typeof meta> = {
  render: () => <ShellRegionFixture />,
}
