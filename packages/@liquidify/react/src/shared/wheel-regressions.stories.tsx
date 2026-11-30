"use client"

import { DatePicker } from "@liquidify/react/date-picker"
import { Dialog } from "@liquidify/react/dialog"
import { Picker, type PickerItem } from "@liquidify/react/picker"
import type { Meta, StoryObj } from "@storybook/react"
import { useEffect, useRef, useState } from "react"

const consumerDateFormatters = (locale?: string) => ({
  monthYearLabel: (year: number, month: number) =>
    new Intl.DateTimeFormat(locale ?? "en-US", { month: "long", year: "numeric" }).format(new Date(year, month, 1)),
  monthName: (month: number, year: number) =>
    new Intl.DateTimeFormat(locale ?? "en-US", { month: "long" }).format(new Date(year, month, 1)),
  weekdayAbbr: (day: number) =>
    new Intl.DateTimeFormat(locale ?? "en-US", { weekday: "short" })
      .format(new Date(2021, 0, 3 + day))
      .toLocaleUpperCase(locale ?? "en-US"),
  weekdayLong: (day: number) =>
    new Intl.DateTimeFormat(locale ?? "en-US", { weekday: "long" }).format(new Date(2021, 0, 3 + day)),
  dayLabel: (date: Date) => new Intl.NumberFormat(locale ?? "en-US", { useGrouping: false }).format(date.getDate()),
  yearLabel: (year: number) => new Intl.NumberFormat(locale ?? "en-US", { useGrouping: false }).format(year),
  fullDateLabel: (date: Date) =>
    new Intl.DateTimeFormat(locale ?? "en-GB", { day: "numeric", month: "long", year: "numeric" }).format(date),
})

const BASE: readonly [PickerItem, PickerItem, PickerItem] = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta" },
  { value: "c", label: "Gamma" },
]
function WheelRegressions() {
  const [value, setValue] = useState("a")
  const [accept, setAccept] = useState(true)
  const [delay, setDelay] = useState(false)
  const [disabled, setDisabled] = useState(false)
  const [translated, setTranslated] = useState(false)
  const [items, setItems] = useState<readonly PickerItem[]>(BASE)
  const [generation, setGeneration] = useState(0)
  const [requests, setRequests] = useState<string[]>([])
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  return (
    <div>
      <button type="button">Before wheel</button>
      <Picker
        variant="wheel"
        aria-label={translated ? "Choix roue" : "Wheel choice"}
        items={items}
        value={value}
        disabled={disabled}
        onChange={(next) => {
          setRequests((previous) => [...previous, `${generation}:${next}`])
          if (accept) {
            if (delay) timer.current = setTimeout(() => setValue(next), 900)
            else setValue(next)
          }
        }}
      />
      <button type="button">After wheel</button>
      <label>
        <input type="checkbox" checked={accept} onChange={(event) => setAccept(event.target.checked)} />
        Accept requests
      </label>
      <label>
        <input type="checkbox" checked={delay} onChange={(event) => setDelay(event.target.checked)} />
        Delay acceptance
      </label>
      <button type="button" onClick={() => setDisabled((previous) => !previous)}>
        Toggle availability
      </button>
      <button type="button" onClick={() => setTranslated((previous) => !previous)}>
        Translate labels
      </button>
      <button type="button" onClick={() => setGeneration((previous) => previous + 1)}>
        Replace callback
      </button>
      <button type="button" onClick={() => setItems(BASE.slice(0, 2))}>
        Remove Gamma
      </button>
      <button
        type="button"
        onClick={() => setItems(BASE.map((item) => (item.value === "c" ? { ...item, disabled: true } : item)))}
      >
        Disable Gamma
      </button>
      <button type="button" onClick={() => setItems([BASE[1], BASE[0], BASE[2]])}>
        Reorder choices
      </button>
      <button type="button" onClick={() => setValue("b")}>
        Choose Beta externally
      </button>
      <output data-testid="accepted">{value}</output>
      <output data-testid="requests">{requests.join(",") || "none"}</output>
      <DatePicker
        aria-label={"DatePicker"}
        formatters={consumerDateFormatters(translated ? "fr-FR" : "en-US")}
        value={new Date(2021, 8, 15)}
        labels={{
          previousMonth: "Previous month",
          nextMonth: "Next month",
          monthAndYear: "Month and year",
          month: "Month",
          year: "Year",
          ...(translated ? { month: "Mois", year: "Année", monthAndYear: "Mois et année" } : undefined),
        }}
        onChange={() => setRequests((previous) => [...previous, "date-change"])}
      />
    </div>
  )
}
function ContainingDialog() {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState("a")
  const [draft, setDraft] = useState("seed")
  const [submits, setSubmits] = useState(0)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open choices
      </button>
      <output data-testid="submits">{submits}</output>
      <Dialog
        title="Delivery choices"
        open={open}
        onOpenChange={setOpen}
        actions={[{ id: "cancel", label: "Cancel", role: "cancel" }]}
      >
        <form
          onSubmit={(event) => {
            event.preventDefault()
            setSubmits((count) => count + 1)
          }}
        >
          <label>
            Draft
            <input value={draft} onChange={(event) => setDraft(event.target.value)} required />
          </label>
          <Picker aria-label="Delivery choice" value={value} items={BASE} onChange={setValue} />
          <button type="submit">Submit choices</button>
        </form>
      </Dialog>
    </>
  )
}
const meta = { title: "Internal/Picker wheel regressions", component: WheelRegressions } satisfies Meta<
  typeof WheelRegressions
>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {}
export const InDialog: Story = { render: () => <ContainingDialog /> }
