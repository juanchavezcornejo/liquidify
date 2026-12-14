import { AppBar, Button, Icon } from "@liquidify/react"
import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { BarSearchField } from "../layouts/BarSearchField"
import { NavigationSplitView } from "../layouts/NavigationSplitView"
import { ReadingLibrary } from "../layouts/ReadingLibrary"
import type { ScrollChromeChange } from "../layouts/useScrollChrome"
import { ExpandableActionsComposition } from "./ExpandableActionsComposition"
import "./adaptive-bar-actions.css"

const meta: Meta<typeof ReadingLibrary> = {
  title: "Templates/Navigation split view",
  component: ReadingLibrary,
  parameters: { layout: "fullscreen" },
  args: { visualDebug: false, sidebarTitle: "Library", separation: "regular", gap: "compact" },
  decorators: [
    (Story) => (
      <div style={{ position: "fixed", inset: 0 }}>
        <Story />
      </div>
    ),
  ],
  argTypes: {
    bothBars: { table: { disable: true }, control: false },
    scrollBehavior: { control: "inline-radio", options: ["minimize", "hide", "pinned"] },
    separation: { control: "inline-radio", options: ["compact", "regular", "spacious"] },
    gap: { control: "inline-radio", options: ["compact", "regular", "spacious"] },
  },
}
export default meta
type Story = StoryObj<typeof meta>

export const Adaptive: Story = {
  args: {
    scrollBehavior: "minimize",
    visualDebug: false,
    gap: "regular",
  },
}
export const Immersive: Story = { args: { scrollBehavior: "hide" } }
export const AlwaysVisible: Story = { args: { scrollBehavior: "pinned" } }
export const VisualDebug: Story = { args: { visualDebug: true } }
export const WithoutSidebarTitle: Story = { args: { sidebarTitle: "" } }
export const CompactSeparation: Story = { args: { separation: "compact", visualDebug: true } }
export const SpaciousSeparation: Story = { args: { separation: "spacious", visualDebug: true } }
export const SpaciousGap: Story = { args: { gap: "spacious" } }
export const BothBars: Story = {
  name: "Both bars with sidebar",
  args: {
    bothBars: true,
    showSidebar: true,
    scrollBehavior: "minimize",
    gap: "regular",
  },
}
export const BothBarsWithoutSidebar: Story = {
  args: { ...BothBars.args, showSidebar: false },
}

export const BothBarsWithoutSidebarMorphingActions: Story = {
  name: "Both bars without sidebar · Morphing actions",
  args: { ...BothBarsWithoutSidebar.args, morphingActions: true },
}

function BarActionComparison() {
  return (
    <div className="lq-bar-action-comparison">
      {(["stack", "row"] as const).flatMap((arrangement) =>
        (["top", "bottom"] as const).map((side) => (
          <section key={`${side}-${arrangement}`} className="lq-bar-action-example">
            <h2>{`${side === "top" ? "Upward" : "Downward"} ${arrangement}`}</h2>
            <ExpandableActionsComposition side={side} arrangement={arrangement} actionCount={2} />
          </section>
        )),
      )}
    </div>
  )
}

export const BothBarsActionComparison: Story = {
  name: "Both bars · Four-layout action comparisons",
  parameters: { controls: { include: ["visualDebug", "separation", "gap"] } },
  render: (args) => (
    <div className="lq-adaptive-action-comparisons">
      <NavigationSplitView
        skipLinkLabel={"Skip to content"}
        backLabel={"Back"}
        compactSidebarLabel={"Navigation"}
        compactSidebarCloseLabel={"Close navigation"}
        sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
        compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
        appName="Action comparisons"
        title="Actions in both bars"
        navigation={null}
        showSidebar={false}
        showCompactNavigation={false}
        scrollBehavior="pinned"
        visualDebug={args.visualDebug}
        separation={args.separation}
        gap={args.gap}
        topBar={{ props: { "aria-label": "Top bar" }, start: null, center: <BarActionComparison />, end: null }}
        bottomBar={{ props: { "aria-label": "Bottom bar" }, start: null, center: <BarActionComparison />, end: null }}
      >
        <div className="lq-bar-action-reading">
          <h1>Actions in both bars.</h1>
          <p>Try all four arrangements in the top and bottom bars. Each button expands independently.</p>
          <p>On a narrow screen, scroll either comparison sideways to reach the other examples.</p>
          {Array.from({ length: 12 }, (_, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: Static numbered reading sections have no reorderable state.
            <section key={`section-${index + 1}`}>
              <h2>Example section {index + 1}</h2>
              <p>
                Scroll this content while the bars stay in place. Choose an action to merge its buttons back together,
                or press Escape to close them and return focus to the trigger.
              </p>
            </section>
          ))}
        </div>
      </NavigationSplitView>
    </div>
  ),
}
export const WideMinimize: Story = {
  args: { ...BothBars.args, minimize: { wide: true } },
}

export const ScrollMinimize: Story = {
  args: { scrollBehavior: "minimize" },
  render: function MinimizeExample(args) {
    const [changes, setChanges] = useState<ScrollChromeChange[]>([])
    const [hidden, setHidden] = useState(0)
    const [shown, setShown] = useState(0)
    return (
      <>
        <ReadingLibrary
          {...args}
          onScrollStateChange={(change) => setChanges((current) => [...current, change])}
          onScrollHide={() => setHidden((count) => count + 1)}
          onScrollShow={() => setShown((count) => count + 1)}
        />
        <output aria-label="Scroll state" style={{ position: "fixed", top: "50%", right: 16, pointerEvents: "none" }}>
          {changes.at(-1)?.current ?? "expanded"}; transitions: {changes.length}; hide: {hidden}; show: {shown}
        </output>
      </>
    )
  },
}

/** Exercises consumer-owned fields and configuration changes without changing the main scroll content. */
export const MinimizeCustomRegions: Story = {
  render: function CustomRegions() {
    const [behavior, setBehavior] = useState<"minimize" | "pinned">("minimize")
    const [disabled, setDisabled] = useState(false)
    const [route, setRoute] = useState(0)
    const [short, setShort] = useState(false)
    return (
      <>
        <NavigationSplitView
          skipLinkLabel={"Skip to content"}
          backLabel={"Back"}
          compactSidebarLabel={"Navigation"}
          compactSidebarCloseLabel={"Close navigation"}
          sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
          compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
          appName="Example"
          title="Custom regions"
          showSidebar={false}
          scrollBehavior={behavior}
          minimize={{ disabled, resetKey: route }}
          showCompactNavigation={false}
          navigation={<Button aria-label="Home">Home</Button>}
          bottomBar={{
            center: (
              <AppBar.MinimizableRegion
                grow
                compactLabel="Search"
                compactIcon={<Icon name="search" />}
                expandLabel="Expand search"
                items={[{ id: "draft", content: <BarSearchField aria-label="Search draft" defaultValue="Draft" /> }]}
              />
            ),
          }}
        >
          {Array.from({ length: short ? 1 : 60 }, (_, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: Static numbered rows have no identity or state beyond their position.
            <p key={`row-${index}`}>Scrollable example row {index + 1}</p>
          ))}
        </NavigationSplitView>
        <fieldset
          aria-label="Example settings"
          style={{ position: "fixed", top: "35%", right: 16, display: "grid", gap: 8 }}
        >
          <Button
            aria-label="Toggle pinned"
            onClick={() => setBehavior((value) => (value === "minimize" ? "pinned" : "minimize"))}
          >
            Toggle pinned
          </Button>
          <Button aria-label="Toggle suspension" onClick={() => setDisabled((value) => !value)}>
            Toggle suspension
          </Button>
          <Button aria-label="Change route" onClick={() => setRoute((value) => value + 1)}>
            Change route
          </Button>
          <Button aria-label="Toggle short content" onClick={() => setShort((value) => !value)}>
            Toggle short content
          </Button>
        </fieldset>
      </>
    )
  },
}

export const ScrollHide: Story = {
  args: { ...BothBars.args, scrollBehavior: "hide" },
  render: function ScrollHideExample(args) {
    const [hidden, setHidden] = useState(0)
    const [shown, setShown] = useState(0)
    return (
      <>
        <ReadingLibrary
          {...args}
          onScrollHide={() => setHidden((count) => count + 1)}
          onScrollShow={() => setShown((count) => count + 1)}
        />
        <output
          aria-label="Scroll callbacks"
          style={{ position: "fixed", bottom: "50%", right: 16, pointerEvents: "none" }}
        >
          Hide: {hidden}; Show: {shown}
        </output>
      </>
    )
  },
}
