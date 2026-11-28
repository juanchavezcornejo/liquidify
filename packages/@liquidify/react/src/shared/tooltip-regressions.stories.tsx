"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Dialog } from "../components/dialog/dialog"
import { Tooltip } from "../components/tooltip/tooltip"

type Ownership = "uncontrolled" | "controlled" | "rejected"

const InputTooltip = ({ ownership }: { ownership: Ownership }): React.ReactElement => {
  const [open, setOpen] = useState(false)
  const [closes, setCloses] = useState(0)
  const descriptionId = `tooltip-ime-description-${ownership}`
  return (
    <section data-testid={`tooltip-ime-${ownership}`}>
      <h2>{ownership}</h2>
      <span id={descriptionId}>Persistent description</span>
      {ownership === "rejected" && (
        <button type="button" onClick={() => setOpen(true)}>
          Show externally
        </button>
      )}
      <Tooltip
        trigger={<input aria-label={`${ownership} draft`} aria-describedby={descriptionId} defaultValue="seed" />}
        label={`${ownership} draft help`}
        {...(ownership === "uncontrolled" ? {} : { open })}
        onOpenChange={(next) => {
          if (!next) setCloses((count) => count + 1)
          if (ownership === "controlled") setOpen(next)
        }}
      />
      <output data-testid="tooltip-close-count">{closes}</output>
    </section>
  )
}

const RegressionFixture = (): React.ReactElement => {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogCloses, setDialogCloses] = useState(0)
  const [tooltipCloses, setTooltipCloses] = useState(0)
  return (
    <section>
      <h1>Tooltip composition regression</h1>
      <input aria-label="Native composition control" defaultValue="seed" />
      <InputTooltip ownership="uncontrolled" />
      <InputTooltip ownership="controlled" />
      <InputTooltip ownership="rejected" />
      <button type="button" onClick={() => setDialogOpen(true)}>
        Open nested dialog
      </button>
      <output data-testid="dialog-close-count">{dialogCloses}</output>
      <output data-testid="nested-tooltip-close-count">{tooltipCloses}</output>
      <Dialog
        title="Tooltip composition dialog"
        open={dialogOpen}
        onOpenChange={(next) => {
          if (!next) setDialogCloses((count) => count + 1)
          setDialogOpen(next)
        }}
        actions={[{ id: "close", label: "Close dialog" }]}
      >
        <span id="nested-tooltip-description">Persistent nested description</span>
        <Tooltip
          trigger={
            <input aria-label="Nested draft" aria-describedby="nested-tooltip-description" defaultValue="seed" />
          }
          label="Nested draft help"
          onOpenChange={(next) => {
            if (!next) setTooltipCloses((count) => count + 1)
          }}
        />
      </Dialog>
    </section>
  )
}

const meta = { title: "Internal/Tooltip regressions", component: RegressionFixture } satisfies Meta<
  typeof RegressionFixture
>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {}
