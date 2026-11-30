"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { useRef, useState } from "react"
import { StoryBlock } from "../../story-kit"
import { Button } from "../button/button"
import { Text } from "../text/text"
import { NavigationStack, type NavigationStackController } from "./navigation-stack"

const meta = {
  title: "Controls/NavigationStack",
  args: { backLabel: "Back", children: "Root", getDestinationKey: String, renderDestination: String },
  component: NavigationStack,
} satisfies Meta<typeof NavigationStack>
export default meta
export const Default: StoryObj<typeof meta> = {
  render: () => (
    <StoryBlock
      title="Content"
      details="The application supplies values and destination content; the stack owns transitions and focus."
    >
      <NavigationStack<string>
        backLabel={"Back"}
        getDestinationKey={(value) => value}
        renderDestination={(value, navigation) => (
          <>
            <Text as="h2" variant="title2" tabIndex={-1}>
              {value}
            </Text>
            <Button aria-label="Open chapter" onClick={() => navigation.push("Next chapter")}>
              Open chapter
            </Button>
          </>
        )}
      >
        {(navigation) => (
          <>
            <Text as="h2" variant="title2" tabIndex={-1}>
              Root
            </Text>
            <Button aria-label="Open chapter" onClick={() => navigation.push("Chapter")}>
              Open chapter
            </Button>
          </>
        )}
      </NavigationStack>
    </StoryBlock>
  ),
}

function InnerStack() {
  return (
    <NavigationStack<string>
      data-testid="inner-stack"
      backLabel="Inner Back"
      getDestinationKey={String}
      renderDestination={(value) => <h3 tabIndex={-1}>{value}</h3>}
    >
      {(navigation) => (
        <>
          <h3 tabIndex={-1}>Inner root</h3>
          <button type="button" onClick={() => navigation.push("Inner detail")}>
            Open inner
          </button>
        </>
      )}
    </NavigationStack>
  )
}

function Destination({ value, navigation }: { value: string; navigation: NavigationStackController<string> }) {
  return (
    <>
      <InnerStack />
      <h2 tabIndex={-1}>{value}</h2>
      <label>
        {value} draft
        <input defaultValue="" />
      </label>
      <button type="button" onClick={() => navigation.push("Second")}>
        Push next
      </button>
      <button type="button" onClick={() => navigation.replace("Replacement")}>
        Replace outer
      </button>
      <button type="button" onClick={navigation.popToRoot}>
        Return to root
      </button>
    </>
  )
}

function RegressionFixture() {
  const stack = useRef<HTMLDivElement>(null)
  const [path, setPath] = useState<readonly string[]>([])
  const [hidden, setHidden] = useState(false)
  const [direction, setDirection] = useState<"ltr" | "rtl">("ltr")
  const [reject, setReject] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setHidden((value) => !value)}>
        Toggle hidden
      </button>
      <button type="button" onClick={() => stack.current?.setAttribute("hidden", "until-found")}>
        Until found
      </button>
      <button type="button" onClick={() => setDirection((value) => (value === "rtl" ? "ltr" : "rtl"))}>
        Toggle direction
      </button>
      <button type="button" onClick={() => setReject((value) => !value)}>
        Toggle rejection
      </button>
      <button type="button" onClick={() => setPath(["Restored"])}>
        Restore outer
      </button>
      <NavigationStack<string>
        ref={stack}
        id="regression-stack"
        data-testid="outer-stack"
        hidden={hidden}
        dir={direction}
        value={path}
        onChange={(next) => {
          if (!reject) setPath(next)
        }}
        backLabel="Outer Back"
        getDestinationKey={String}
        renderDestination={(value, navigation) => <Destination value={value} navigation={navigation} />}
      >
        {(navigation) => (
          <>
            <InnerStack />
            <h2 tabIndex={-1}>Outer root</h2>
            <label>
              Root draft
              <input defaultValue="" />
            </label>
            <button type="button" onClick={() => navigation.push("First")}>
              Open outer
            </button>
          </>
        )}
      </NavigationStack>
    </>
  )
}

export const Ownership: StoryObj<typeof meta> = { render: () => <RegressionFixture /> }
