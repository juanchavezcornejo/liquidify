"use client"

import { GlassPrimitive } from "@liquidify/glass"
import type { Meta, StoryObj } from "@storybook/react"
import { type KeyboardEvent, useState } from "react"
import { StoryBlock } from "../../story-kit"
import { Button } from "../button/button"
import { NavigationSplitView } from "../navigation-split-view/navigation-split-view"
import { MinimizableBarRegion } from "./minimizable-bar-region"

const meta = {
  title: "Controls/MinimizableBarRegion",
  component: MinimizableBarRegion,
  args: {
    mode: "independent",
    defaultMinimized: true,
    expandLabel: "Expand actions",
    items: [{ id: "action", content: <Button aria-label="Action">Action</Button> }],
  },
} satisfies Meta<typeof MinimizableBarRegion>
export default meta
export const Default: StoryObj<typeof meta> = {
  render: (args) => (
    <StoryBlock title="Content" details="Compose caller-owned controls using the public layout API.">
      <MinimizableBarRegion {...args} />
    </StoryBlock>
  ),
}

/** The application owns whether its controls are disabled. */
export const DisabledControls: StoryObj<typeof meta> = {
  ...Default,
  args: { trigger: (props) => <Button loadingLabel="Loading" {...props} disabled /> },
}

/** Controlled commits can originate from application commands while a field has focus. */
function FocusRegression({
  layout = false,
  kind = "input",
}: {
  layout?: boolean
  kind?: "input" | "textarea" | "select"
}) {
  const [minimized, setMinimized] = useState(false)
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "F8") {
      event.preventDefault()
      setMinimized(true)
    }
  }
  const field =
    kind === "textarea" ? (
      <textarea aria-label="Retained draft" defaultValue="seed" onKeyDown={onKeyDown} />
    ) : kind === "select" ? (
      <select aria-label="Retained draft" onKeyDown={onKeyDown}>
        <option>Seed</option>
      </select>
    ) : (
      <input aria-label="Retained draft" defaultValue="seed" onKeyDown={onKeyDown} />
    )
  const region = (
    <MinimizableBarRegion
      {...(layout ? {} : ({ mode: "independent", minimized, onMinimizedChange: setMinimized } as const))}
      expandLabel="Restore actions"
      trigger={(props) => (
        <Button loadingLabel="Loading" {...props} aria-label="Restore actions">
          Restore actions
        </Button>
      )}
      items={[
        {
          id: "fields",
          content: (
            <GlassPrimitive>
              <span aria-current="page">Current item</span>
              <button type="button" disabled aria-current="page">
                Disabled selected item
              </button>
              <div hidden>
                <button type="button" aria-current="page">
                  Hidden selected item
                </button>
              </div>
              {field}
            </GlassPrimitive>
          ),
        },
      ]}
    />
  )
  if (layout)
    return (
      <NavigationSplitView
        skipLinkLabel={"Skip to content"}
        backLabel={"Back"}
        compactSidebarLabel={"Navigation"}
        compactSidebarCloseLabel={"Close navigation"}
        sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
        compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
        topBar={null}
        bottomBar={{
          state: minimized ? "minimized" : "expanded",
          onStateChange: (next) => setMinimized(next === "minimized"),
          center: region,
        }}
      >
        <Button aria-label="Outside minimize" onClick={() => setMinimized(true)}>
          Outside minimize
        </Button>
      </NavigationSplitView>
    )
  return (
    <>
      <Button aria-label="Outside minimize" onClick={() => setMinimized(true)}>
        Outside minimize
      </Button>
      {region}
    </>
  )
}
export const ControlledFocus: StoryObj<typeof meta> = { render: () => <FocusRegression /> }
export const LayoutFocus: StoryObj<typeof meta> = { render: () => <FocusRegression layout /> }
export const TextareaFocus: StoryObj<typeof meta> = { render: () => <FocusRegression kind="textarea" /> }
export const SelectFocus: StoryObj<typeof meta> = { render: () => <FocusRegression kind="select" /> }

function GrowthExample({ initialGrow = false }: { initialGrow?: boolean }) {
  const [grow, setGrow] = useState(initialGrow)
  return (
    <>
      <Button aria-label="Toggle growth" onClick={() => setGrow(!grow)}>
        Toggle growth
      </Button>
      <MinimizableBarRegion
        mode="independent"
        grow={grow}
        expandLabel="Restore"
        items={[
          { id: "action", content: <Button aria-label="Wide caller-owned action">Wide caller-owned action</Button> },
        ]}
      />
    </>
  )
}
export const GrowthProbe: StoryObj<typeof meta> = { render: () => <GrowthExample /> }
export const GrowingFromMount: StoryObj<typeof meta> = { render: () => <GrowthExample initialGrow /> }
