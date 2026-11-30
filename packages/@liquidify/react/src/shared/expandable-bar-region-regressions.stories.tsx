"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useRef, useState } from "react"
import { Button } from "../components/button/button"
import { ExpandableBarRegion } from "../components/expandable-bar-region/expandable-bar-region"
import { Block, Stack, StoryBlock } from "../story-kit"

function RegressionFixture({ controlled = false }: { controlled?: boolean }) {
  const [side, setSide] = useState<"top" | "bottom">("bottom")
  const [open, setOpen] = useState(true)
  const [accept, setAccept] = useState(true)
  const [focusMode, setFocusMode] = useState("default")
  const [consume, setConsume] = useState(false)
  const [trace, setTrace] = useState<string[]>([])
  const [requests, setRequests] = useState<boolean[]>([])
  const outside = useRef<HTMLButtonElement>(null)
  return (
    <StoryBlock title="Disclosure regression cases" details="Change placement without replacing caller-owned controls.">
      <Stack>
        <div>
          <button type="button" onClick={() => setSide("top")}>
            Place above
          </button>
          <button type="button" onClick={() => setSide("bottom")}>
            Place below
          </button>
          <button type="button" onClick={() => setOpen(false)}>
            Parent close
          </button>
          <button type="button" onClick={() => setTrace([])}>
            Clear trace
          </button>
          <label>
            Focus policy{" "}
            <select aria-label="Focus policy" value={focusMode} onChange={(event) => setFocusMode(event.target.value)}>
              <option value="default">Default</option>
              <option value="cancel">Cancel</option>
              <option value="outside">Outside</option>
            </select>
          </label>
          <label>
            <input type="checkbox" checked={consume} onChange={(event) => setConsume(event.target.checked)} />
            Consume Escape
          </label>
          <label>
            <input type="checkbox" checked={accept} onChange={(event) => setAccept(event.target.checked)} />
            Accept requests
          </label>
        </div>
        <Block pad="calc(var(--lq-space-24) * 6)">
          <ExpandableBarRegion
            actionLabels={{ expand: "Expand actions", close: "Close actions" }}
            label="Actions"
            side={side}
            defaultOpen
            {...(controlled ? { open } : {})}
            onOpenChange={(next) => {
              setRequests((values) => [...values, next])
              if (accept) setOpen(next)
            }}
            onCloseAutoFocus={(event) => {
              setTrace((values) => [...values, "callback"])
              if (focusMode !== "default") event.preventDefault()
              if (focusMode === "outside") outside.current?.focus()
            }}
            trigger={(props) => (
              <Button loadingLabel="Loading" {...props} onFocus={() => setTrace((values) => [...values, "trigger"])} />
            )}
            items={[
              {
                id: "draft",
                content: (
                  <input
                    aria-label="Retained draft"
                    defaultValue="seed"
                    onKeyDown={(event) => {
                      if (consume) event.preventDefault()
                    }}
                  />
                ),
              },
              {
                id: "finish",
                content: ({ close }) => (
                  <Button aria-label="Finish editing" onClick={close}>
                    Finish editing
                  </Button>
                ),
              },
            ]}
          />
        </Block>
        <button type="button" ref={outside}>
          Outside destination
        </button>
        <output data-testid="focus-trace">{JSON.stringify(trace)}</output>
        <output data-testid="open-requests">{JSON.stringify(requests)}</output>
      </Stack>
    </StoryBlock>
  )
}

const meta = {
  title: "Controls/ExpandableBarRegion regressions",
  component: RegressionFixture,
} satisfies Meta<typeof RegressionFixture>
export default meta
export const Uncontrolled: StoryObj<typeof meta> = {}
export const Controlled: StoryObj<typeof meta> = { args: { controlled: true } }
