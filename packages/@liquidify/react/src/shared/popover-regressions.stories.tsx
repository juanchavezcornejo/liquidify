"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { type ReactElement, useLayoutEffect, useRef, useState } from "react"
import { Popover } from "../components/popover/popover"
import { Stack, StoryBlock } from "../story-kit"

type Variant =
  | "hidden"
  | "ancestor"
  | "display"
  | "visibility"
  | "inert"
  | "disabled"
  | "hidden-input"
  | "negative"
  | "order"
  | "empty"
  | "caller"

const ChosenFocus = (): ReactElement => {
  const ref = useRef<HTMLInputElement>(null)
  useLayoutEffect(() => {
    ref.current?.focus()
  }, [])
  return (
    <>
      <button type="button">First control</button>
      <input ref={ref} aria-label="Chosen draft" />
    </>
  )
}

const FocusBody = ({ variant }: { variant: Variant }): ReactElement => {
  if (variant === "empty")
    return (
      <>
        <button type="button" hidden>
          Skip
        </button>
        <button type="button" disabled>
          Disabled
        </button>
        <p>Read-only details</p>
      </>
    )
  if (variant === "caller") return <ChosenFocus />
  if (variant === "order")
    return (
      <>
        {/* biome-ignore lint/a11y/noPositiveTabindex: Adversarial fixture verifies native keyboard ordering. */}
        <button type="button" tabIndex={2}>
          Second control
        </button>
        {/* biome-ignore lint/a11y/noPositiveTabindex: Adversarial fixture verifies native keyboard ordering. */}
        <button type="button" tabIndex={1}>
          First control
        </button>
      </>
    )
  const leading = {
    hidden: (
      <button type="button" hidden>
        Skip
      </button>
    ),
    ancestor: (
      <div hidden>
        <button type="button">Skip</button>
      </div>
    ),
    display: (
      <button type="button" style={{ display: "none" }}>
        Skip
      </button>
    ),
    visibility: (
      <div style={{ visibility: "hidden" }}>
        <button type="button">Skip</button>
      </div>
    ),
    inert: (
      <div inert>
        <button type="button">Skip</button>
      </div>
    ),
    disabled: (
      <fieldset disabled>
        <button type="button">Skip</button>
      </fieldset>
    ),
    "hidden-input": <input type="hidden" />,
    negative: (
      <button type="button" tabIndex={-1}>
        Skip
      </button>
    ),
  }[variant]
  return (
    <>
      {leading}
      <input aria-label="Visible draft" />
    </>
  )
}

const RegressionPopover = ({
  kind = "focus",
  variant = "hidden",
  controlled = false,
  controlledDraft = false,
}: {
  kind?: "focus" | "ime"
  variant?: Variant
  controlled?: boolean
  controlledDraft?: boolean
}): ReactElement => {
  const [open, setOpen] = useState(false)
  const [requests, setRequests] = useState<boolean[]>([])
  const [draft, setDraft] = useState("Seed")
  return (
    <StoryBlock
      title="Popover regression fixture"
      details="Focus eligibility and composing input in a nonmodal disclosure."
    >
      <Stack>
        <Popover
          trigger={<button type="button">Open details</button>}
          open={controlled ? open : undefined}
          onOpenChange={(next) => {
            setOpen(next)
            setRequests((previous) => [...previous, next])
          }}
          aria-label="Document details"
        >
          {kind === "focus" ? (
            <FocusBody variant={variant} />
          ) : (
            <input
              id="regression-draft"
              aria-label="Draft"
              value={controlledDraft ? draft : undefined}
              defaultValue={controlledDraft ? undefined : "Seed"}
              onChange={(event) => setDraft(event.currentTarget.value)}
            />
          )}
        </Popover>
        <output aria-label="Open requests">{JSON.stringify(requests)}</output>
        <button type="button">Outside target</button>
      </Stack>
    </StoryBlock>
  )
}

const meta = { title: "Presentational/Popover regressions", component: RegressionPopover } satisfies Meta<
  typeof RegressionPopover
>
export default meta
type Story = StoryObj<typeof meta>

export const FocusEntry: Story = { args: { kind: "focus", variant: "hidden" } }
export const ImeEditor: Story = { args: { kind: "ime" } }
