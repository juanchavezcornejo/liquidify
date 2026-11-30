"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { StoryBlock } from "../../story-kit"
import { Button } from "../button/button"
import { NavigationSplitView } from "../navigation-split-view/navigation-split-view"
import { TextField } from "../text-field/text-field"
import { AppBar } from "./app-bar"

const meta = {
  title: "Presentational/AppBar",
  component: AppBar,
  args: {
    placement: "top",
    slots: {
      start: <Button aria-label="Back">Back</Button>,
      center: <TextField aria-label="Search" />,
      end: <Button aria-label="Done">Done</Button>,
    },
  },
} satisfies Meta<typeof AppBar>
export default meta
export const Default: StoryObj<typeof meta> = {
  render: (args) => (
    <StoryBlock title="Content" details="Compose caller-owned controls using the public layout API.">
      <AppBar {...args} />
    </StoryBlock>
  ),
}

/** The application owns whether its controls are disabled. */
export const DisabledControls: StoryObj<typeof meta> = {
  ...Default,
  args: {
    slots: {
      start: (
        <Button aria-label="Back" disabled>
          Back
        </Button>
      ),
      center: <TextField disabled aria-label="Search" />,
      end: (
        <Button aria-label="Done" disabled>
          Done
        </Button>
      ),
    },
  },
}

/** Native hiding keeps caller-owned drafts mounted in both application bars. */
function HiddenAttributeExample() {
  const [topHidden, setTopHidden] = useState(false)
  const [bottomHidden, setBottomHidden] = useState(false)
  const [actions, setActions] = useState(0)
  return (
    <NavigationSplitView
      skipLinkLabel={"Skip to content"}
      backLabel={"Back"}
      compactSidebarLabel={"Navigation"}
      compactSidebarCloseLabel={"Close navigation"}
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      title="Hidden bars"
      showSidebar={false}
      topBar={{
        props: { id: "hidden-top-bar", hidden: topHidden },
        center: <input aria-label="Top bar draft" defaultValue="top seed" />,
        end: (
          <Button aria-label="Top action" onClick={() => setActions((count) => count + 1)}>
            Top action
          </Button>
        ),
      }}
      bottomBar={{
        props: { id: "hidden-bottom-bar", hidden: bottomHidden },
        center: <input aria-label="Bottom bar draft" defaultValue="bottom seed" />,
        end: (
          <Button aria-label="Bottom action" onClick={() => setActions((count) => count + 1)}>
            Bottom action
          </Button>
        ),
      }}
    >
      <Button aria-label="Hide top bar" onClick={() => setTopHidden(true)}>
        Hide top bar
      </Button>
      <Button aria-label="Show top bar" onClick={() => setTopHidden(false)}>
        Show top bar
      </Button>
      <Button aria-label="Hide bottom bar" onClick={() => setBottomHidden(true)}>
        Hide bottom bar
      </Button>
      <Button aria-label="Show bottom bar" onClick={() => setBottomHidden(false)}>
        Show bottom bar
      </Button>
      <input aria-label="Outside bar draft" defaultValue="outside" />
      <output aria-label="Bar actions">{actions}</output>
      <header id="native-top-bar" hidden={topHidden}>
        <input aria-label="Native top draft" defaultValue="native top" />
      </header>
      <footer id="native-bottom-bar" hidden={bottomHidden}>
        <input aria-label="Native bottom draft" defaultValue="native bottom" />
      </footer>
      <a href="#native-top-bar">Reveal native top fragment</a>
      <a href="#hidden-top-bar">Reveal AppBar top fragment</a>
      <a href="#native-bottom-bar">Reveal native bottom fragment</a>
      <a href="#hidden-bottom-bar">Reveal AppBar bottom fragment</a>
    </NavigationSplitView>
  )
}

export const HiddenAttribute: StoryObj<typeof meta> = { render: () => <HiddenAttributeExample /> }
