"use client"

import { GlassPrimitive } from "@liquidify/glass"
import type { Meta, StoryObj } from "@storybook/react"
import { useRef, useState } from "react"
import { Button } from "../components/button/button"
import { MinimizableBarRegion } from "../components/minimizable-bar-region/minimizable-bar-region"
import { NavigationSplitView } from "../components/navigation-split-view/navigation-split-view"

function FocusIntent({ layout = false, custom = false }: { layout?: boolean; custom?: boolean }) {
  const [minimized, setMinimized] = useState(true)
  const [policy, setPolicy] = useState("decline")
  const [requests, setRequests] = useState(0)
  const [autofocus, setAutofocus] = useState(0)
  const [triggerKey, setTriggerKey] = useState(0)
  const outside = useRef<HTMLInputElement>(null)
  const request = () => {
    setRequests((count) => count + 1)
    if (policy !== "decline") setMinimized(false)
  }
  const region = (
    <MinimizableBarRegion
      {...(layout ? {} : { mode: "independent" as const, minimized, onMinimizedChange: request })}
      expandLabel="Restore controls"
      trigger={
        custom
          ? (props) => (
              <Button loadingLabel="Loading" {...props} key={triggerKey}>
                Custom restore
              </Button>
            )
          : undefined
      }
      onExpandAutoFocus={(event) => {
        setAutofocus((count) => count + 1)
        if (policy === "cancel") event.preventDefault()
        if (policy === "redirect") outside.current?.focus()
      }}
      items={[
        {
          id: "draft",
          content: (
            <GlassPrimitive>
              <input aria-label="Retained focus draft" defaultValue="inner seed" />
            </GlassPrimitive>
          ),
        },
        {
          id: "selected",
          content: (
            <Button aria-label="Selected focus action" aria-current="page">
              Selected
            </Button>
          ),
        },
      ]}
    />
  )
  return (
    <fieldset
      aria-label="Focus intent probe"
      onKeyDown={(event) => {
        if (event.key === "F9") {
          event.preventDefault()
          setMinimized(false)
        }
        if (event.key === "F8") {
          event.preventDefault()
          setMinimized(true)
        }
        if (event.key === "F10") {
          event.preventDefault()
          setTriggerKey((key) => key + 1)
        }
      }}
    >
      <label>
        Expansion policy{" "}
        <select value={policy} onChange={(event) => setPolicy(event.target.value)}>
          <option value="decline">Decline</option>
          <option value="accept">Accept</option>
          <option value="cancel">Cancel autofocus</option>
          <option value="redirect">Redirect autofocus</option>
        </select>
      </label>
      <input aria-label="Outside focus draft" defaultValue="outside seed" ref={outside} />
      <output data-testid="focus-requests">{requests}</output>
      <output data-testid="focus-handoffs">{autofocus}</output>
      {layout ? (
        <NavigationSplitView
          skipLinkLabel={"Skip to content"}
          backLabel={"Back"}
          compactSidebarLabel={"Navigation"}
          compactSidebarCloseLabel={"Close navigation"}
          sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
          compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
          topBar={null}
          bottomBar={{ state: minimized ? "minimized" : "expanded", onStateChange: request, center: region }}
        >
          {null}
        </NavigationSplitView>
      ) : (
        region
      )}
    </fieldset>
  )
}

const meta = {
  title: "Controls/MinimizableBarRegion/Focus regressions",
  component: FocusIntent,
  args: { layout: false, custom: false },
} satisfies Meta<typeof FocusIntent>
export default meta
export const ControlledIntent: StoryObj<typeof meta> = {}
export const NativeSummary: StoryObj<typeof meta> = {
  render: () => (
    <MinimizableBarRegion
      mode="independent"
      defaultMinimized
      expandLabel="Restore summary controls"
      items={[
        {
          id: "details",
          content: (
            <GlassPrimitive>
              <details>
                <summary>Native options</summary>
                <button type="button" aria-current="page">
                  Concealed selected action
                </button>
              </details>
            </GlassPrimitive>
          ),
        },
      ]}
    />
  ),
}
