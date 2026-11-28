"use client"

import { IncreaseContrast } from "@liquidify/glass"
import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Toggle } from "../components/toggle/toggle"

function ActivationCases() {
  const [accepted, setAccepted] = useState(false)
  const [delayed, setDelayed] = useState(false)
  const [events, setEvents] = useState<string[]>([])
  const record = (id: string, value: boolean) => setEvents((previous) => [...previous, `${id}:${value}`])
  return (
    <>
      <Toggle aria-label="Rejected off" checked={false} onChange={(value) => record("rejected-off", value)} />
      <Toggle aria-label="Rejected on" checked onChange={(value) => record("rejected-on", value)} />
      <Toggle
        aria-label="Accepted"
        checked={accepted}
        onChange={(value) => {
          setAccepted(value)
          record("accepted", value)
        }}
      />
      <Toggle
        aria-label="External during delay"
        checked={delayed}
        onChange={() => {
          setDelayed(true)
          window.setTimeout(() => setDelayed(false), 60)
        }}
      />
      <Toggle aria-label="Uncontrolled" onChange={(value) => record("uncontrolled", value)} />
      <Toggle variant="checkbox" aria-label="Checkbox" onChange={(value) => record("checkbox", value)}>
        Checkbox
      </Toggle>
      <Toggle variant="button" aria-label="Button" onChange={(value) => record("button", value)}>
        Button
      </Toggle>
      <Toggle
        variant="checkbox"
        aria-label="Mixed false"
        checked={false}
        indeterminate
        onChange={(value) => record("mixed-false", value)}
      >
        Mixed false
      </Toggle>
      <Toggle
        variant="checkbox"
        aria-label="Mixed true"
        checked
        indeterminate
        onChange={(value) => record("mixed-true", value)}
      >
        Mixed true
      </Toggle>
      <Toggle
        variant="checkbox"
        aria-label="Cancelled checkbox"
        onClick={(event) => event.preventDefault()}
        onChange={(value) => record("cancelled", value)}
      >
        Cancelled checkbox
      </Toggle>
      <Toggle
        variant="button"
        aria-label="Cancelled button"
        onClick={(event) => event.preventDefault()}
        onChange={(value) => record("cancelled", value)}
      >
        Cancelled button
      </Toggle>
      <output data-testid="events">{events.join(",")}</output>
    </>
  )
}

function ReflowCases() {
  const [contrast, setContrast] = useState<"auto" | "on">("auto")
  return (
    <IncreaseContrast level={contrast}>
      <style>{`
        .toggle-reflow-host { width:100%; max-width:272px; margin-block:16px }
        .toggle-reflow-host[data-layout="flex"] { display:flex; flex-wrap:wrap }
        .toggle-reflow-host[data-layout="grid"] { display:grid; grid-template-columns:1fr }
      `}</style>
      <button type="button" onClick={() => setContrast("on")}>
        Increase contrast
      </button>
      {(["flex", "grid", "block"] as const).flatMap((layout) =>
        (["ltr", "rtl"] as const).flatMap((direction) =>
          (["small", "regular"] as const).map((size) => (
            <div
              key={`${layout}-${direction}-${size}`}
              className="toggle-reflow-host"
              data-layout={layout}
              dir={direction}
            >
              <Toggle variant="checkbox" size={size} aria-label={`${layout}-${direction}-${size}`}>
                Recevoir toutes les notifications concernant les nouvelles fonctionnalités et les mises à jour de
                sécurité
              </Toggle>
            </div>
          )),
        ),
      )}
      <div className="toggle-reflow-host" data-layout="flex">
        <Toggle variant="checkbox" aria-label="Unbroken">
          VeryLongUnbrokenLocalizedPreferenceNameThatMustRemainReadableWithinTheAvailableWidth
        </Toggle>
      </div>
    </IncreaseContrast>
  )
}

const meta = { title: "Internal/Toggle regressions", component: Toggle } satisfies Meta<typeof Toggle>
export default meta
type Story = StoryObj<typeof meta>
export const Activation: Story = { render: () => <ActivationCases /> }
export const Reflow: Story = { render: () => <ReflowCases /> }
