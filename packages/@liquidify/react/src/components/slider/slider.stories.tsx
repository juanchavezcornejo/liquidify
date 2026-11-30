"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useId, useState } from "react"
import { Icon } from "../../icon"
import { LIQUID_COLORS } from "../../liquid-component-props"
import { Block, Caption, Grid, Stack, StoryBlock } from "../../story-kit"
import { Button } from "../button/button"
import { ColorPicker } from "../color-picker/color-picker"
import { DatePicker } from "../date-picker/date-picker"
import { Picker } from "../picker/picker"
import { SegmentedControl } from "../segmented-control/segmented-control"
import { Stepper } from "../stepper/stepper"
import { Toggle } from "../toggle/toggle"
import { Slider } from "./slider"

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

const meta = {
  title: "Controls/Slider",
  component: Slider,
  args: { "aria-label": "Volume" },
  argTypes: {
    value: { control: "number" },
    defaultValue: { control: "number" },
    min: { control: "number" },
    max: { control: "number" },
    step: { control: "number" },
    disabled: { control: "boolean" },
    variant: { control: "select", options: ["plain", "stepped", "bounds"] },
    tint: { control: "select", options: LIQUID_COLORS },
  },
} satisfies Meta<typeof Slider>

export default meta

type Story = StoryObj<typeof meta>

// A controlled, live example — owns its own value state so `value` +
// `onChange` drive the thumb from a real drag/keyboard gesture, not a fixed
// defaultValue snapshot.
const LiveSlider = () => {
  const [value, setValue] = useState(0.5)
  return (
    <Stack gap="var(--lq-space-8)">
      <Slider aria-label="Controlled volume" value={value} onChange={setValue} />
      <Caption>{Math.round(value * 100)}%</Caption>
    </Stack>
  )
}

export const Default: Story = {
  render: () => (
    // No wrapper styling: the page renders Sliders 1:1 with the engine; layout
    // and prose come only from the sanctioned story-kit primitives (ADR-0020).
    <Stack>
      <StoryBlock
        title="States & Content"
        details="Four positions across the track — rest, mid, max, and disabled; disabled fades the fill and thumb."
      >
        <Block>
          <Stack gap="var(--lq-space-12)">
            <Stack gap="var(--lq-space-8)">
              <Slider aria-label="Rest" defaultValue={0.4} />
              <Caption>rest</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Slider aria-label="Mid" defaultValue={0.55} />
              <Caption>mid</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Slider aria-label="Max" defaultValue={1} />
              <Caption>max</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Slider aria-label="Disabled" disabled defaultValue={0.6} />
              <Caption>disabled</Caption>
            </Stack>
          </Stack>
        </Block>
      </StoryBlock>

      <StoryBlock
        title="Styles"
        details="Three track variants — plain (continuous), stepped (snaps to step), and bounds (volume glyphs flank a shortened track)."
      >
        <Block>
          <Stack gap="var(--lq-space-12)">
            <Stack gap="var(--lq-space-8)">
              <Slider aria-label="Plain" variant="plain" defaultValue={0.5} />
              <Caption>plain — continuous full-width track</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Slider aria-label="Stepped" variant="stepped" step={0.1} defaultValue={0.5} />
              <Caption>stepped — snaps to step (0.1 across 0–1)</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Slider
                aria-label="Bounds"
                variant="bounds"
                defaultValue={0.5}
                minLabel={<Icon name="volume" />}
                maxLabel={<Icon name="volume-high" />}
              />
              <Caption>bounds — volume glyphs flank a shortened track</Caption>
            </Stack>
          </Stack>
        </Block>
      </StoryBlock>

      <StoryBlock
        title="Tint palette"
        details="All 13 system tints at 60% fill — track fill and thumb glow both track the active tint token."
      >
        <Block>
          <Grid cols={2} gap="var(--lq-space-8)" colSize="1fr">
            {LIQUID_COLORS.map((tint) => (
              <Stack key={tint} gap="var(--lq-space-8)">
                <Slider aria-label={`${tint} fill`} tint={tint} defaultValue={0.6} />
                <Caption>{tint}</Caption>
              </Stack>
            ))}
          </Grid>
        </Block>
      </StoryBlock>

      <StoryBlock
        title="Controlled"
        details="A live, controlled track — value + onChange round-trip through parent state; the caption mirrors the committed percentage."
      >
        <Block>
          <LiveSlider />
        </Block>
      </StoryBlock>
    </Stack>
  ),
}

// Deterministic state/interruption fixture: the component presentation is the
// same as the regular stories; surrounding buttons expose parent-owned changes.
const P2ControlsFixture = () => {
  const [color, setColor] = useState("#ff0000")
  const [colorPolicy, setColorPolicy] = useState("reject")
  const [colorRequest, setColorRequest] = useState("")
  const [dateBound, setDateBound] = useState<"none" | "partial" | "all">("none")
  const [dateRequests, setDateRequests] = useState(0)
  const [sliderDisabled, setSliderDisabled] = useState(false)
  const [sliderEdits, setSliderEdits] = useState<boolean[]>([])
  const [stepperDisabled, setStepperDisabled] = useState(false)
  const [stepperMounted, setStepperMounted] = useState(true)
  const [stepperEdits, setStepperEdits] = useState<boolean[]>([])
  const [stepperChanges, setStepperChanges] = useState(0)
  const [callbackStepperDisabled, setCallbackStepperDisabled] = useState(false)
  const [callbackStepperEdits, setCallbackStepperEdits] = useState<boolean[]>([])
  const [callbackStepperChanges, setCallbackStepperChanges] = useState(0)
  const [toggleDisabled, setToggleDisabled] = useState(false)
  const [toggleChanges, setToggleChanges] = useState(0)
  const [mixed, setMixed] = useState(true)
  const [mixedRequests, setMixedRequests] = useState(0)
  return (
    <Stack>
      <StoryBlock
        title="ColorPicker controlled requests"
        details="Parent rejection, acceptance, transformation, and delayed acceptance."
      >
        <label>
          Color policy{" "}
          <select
            aria-label="Color policy"
            value={colorPolicy}
            onChange={(event) => setColorPolicy(event.currentTarget.value)}
          >
            <option value="reject">Reject</option>
            <option value="accept">Accept</option>
            <option value="transform">Transform</option>
            <option value="delay">Delay</option>
          </select>
        </label>
        <ColorPicker
          label={<span>Hidden stroke</span>}
          labelsHidden
          aria-label="Explicit stroke"
          supportsOpacity={false}
          value={color}
          onChange={(next) => {
            setColorRequest(next)
            if (colorPolicy === "accept") setColor(next)
            if (colorPolicy === "transform") setColor("#00ff00")
          }}
        />
        <button type="button" onClick={() => setColor(colorRequest)}>
          Accept pending color
        </button>
        <output data-testid="color-request">{colorRequest}</output>
        <output data-testid="color-committed">{color}</output>
      </StoryBlock>
      <StoryBlock
        title="DatePicker bounds"
        details="Bounds repair the focus target without changing the selected date."
      >
        <button type="button" onClick={() => setDateBound("partial")}>
          Limit September days
        </button>
        <button type="button" onClick={() => setDateBound("all")}>
          Block September
        </button>
        <DatePicker
          labels={{
            previousMonth: "Previous month",
            nextMonth: "Next month",
            monthAndYear: "Month and year",
            month: "Month",
            year: "Year",
          }}
          formatters={consumerDateFormatters()}
          aria-label="Bounded date"
          value={new Date(2021, 8, 15)}
          min={
            dateBound === "none"
              ? undefined
              : new Date(2021, dateBound === "partial" ? 8 : 9, dateBound === "partial" ? 20 : 1)
          }
          onChange={() => setDateRequests((count) => count + 1)}
        />
        <output data-testid="date-requests">{dateRequests}</output>
      </StoryBlock>
      <StoryBlock
        title="Pointer editing"
        details="Release outside, disable, and unmount are observable through the parent-owned editing log."
      >
        <button type="button" onClick={() => setSliderDisabled((value) => !value)}>
          Toggle Slider disabled
        </button>
        <Slider
          aria-label="P2 volume"
          defaultValue={0.25}
          disabled={sliderDisabled}
          onEditingChanged={(editing) => setSliderEdits((events) => [...events, editing])}
        />
        <output data-testid="slider-edits">{JSON.stringify(sliderEdits)}</output>
        <button type="button" onClick={() => setStepperDisabled((value) => !value)}>
          Toggle Stepper disabled
        </button>
        <button type="button" onClick={() => setStepperMounted((value) => !value)}>
          Toggle Stepper mounted
        </button>
        {stepperMounted ? (
          <Stepper
            incrementLabel={"P2 quantity, Increment"}
            decrementLabel={"P2 quantity, Decrement"}
            aria-label="P2 quantity"
            defaultValue={5}
            disabled={stepperDisabled}
            onChange={() => setStepperChanges((count) => count + 1)}
            onEditingChanged={(editing) => setStepperEdits((events) => [...events, editing])}
          >
            Quantity
          </Stepper>
        ) : null}
        <output data-testid="stepper-edits">{JSON.stringify(stepperEdits)}</output>
        <output data-testid="stepper-changes">{stepperChanges}</output>
        <button type="button" onClick={() => setCallbackStepperDisabled((value) => !value)}>
          Toggle callback Stepper disabled
        </button>
        <Stepper
          incrementLabel={"P2 custom quantity, Increment"}
          decrementLabel={"P2 custom quantity, Decrement"}
          aria-label="P2 custom quantity"
          disabled={callbackStepperDisabled}
          onIncrement={() => setCallbackStepperChanges((count) => count + 1)}
          onDecrement={() => setCallbackStepperChanges((count) => count + 1)}
          onEditingChanged={(editing) => setCallbackStepperEdits((events) => [...events, editing])}
        >
          Custom quantity
        </Stepper>
        <output data-testid="callback-stepper-edits">{JSON.stringify(callbackStepperEdits)}</output>
        <output data-testid="callback-stepper-changes">{callbackStepperChanges}</output>
      </StoryBlock>
      <StoryBlock
        title="Toggle request boundaries"
        details="Disabling cancels a drag; mixed activation is visible even with a true backing value."
      >
        <button type="button" onClick={() => setToggleDisabled((value) => !value)}>
          Toggle switch disabled
        </button>
        <Toggle
          aria-label="P2 power"
          disabled={toggleDisabled}
          onChange={() => setToggleChanges((count) => count + 1)}
        />
        <output data-testid="toggle-changes">{toggleChanges}</output>
        <Toggle
          variant="checkbox"
          checked
          indeterminate={mixed}
          onChange={() => {
            setMixed(false)
            setMixedRequests((count) => count + 1)
          }}
        >
          Mixed permissions
        </Toggle>
        <output data-testid="mixed-requests">{mixedRequests}</output>
      </StoryBlock>
    </Stack>
  )
}

export const P2ControlsContract: Story = {
  render: () => <P2ControlsFixture />,
}

const P3ControlsFixture = () => {
  const [rtl, setRtl] = useState(false)
  const [disabled, setDisabled] = useState(false)
  const [accept, setAccept] = useState(false)
  const [fit, setFit] = useState(false)
  const [removed, setRemoved] = useState(false)
  const [value, setValue] = useState("a")
  const [requests, setRequests] = useState<string[]>([])
  const items = [
    { value: "a", label: "Configuración inicial" },
    { value: "b", label: "Préférences" },
    { value: "c", label: "إعدادات متقدمة" },
  ].filter((item) => !removed || item.value !== "a")
  const request = (next: string) => {
    setRequests((previous) => [...previous, next])
    if (accept) setValue(next)
  }
  return (
    <Stack>
      <button type="button" onClick={() => setRtl((previous) => !previous)}>
        Toggle direction
      </button>
      <button type="button" onClick={() => setDisabled((previous) => !previous)}>
        Toggle controls disabled
      </button>
      <button type="button" onClick={() => setAccept((previous) => !previous)}>
        Toggle parent acceptance
      </button>
      <button type="button" onClick={() => setFit((previous) => !previous)}>
        Toggle fit distribution
      </button>
      <button type="button" onClick={() => setRemoved((previous) => !previous)}>
        Toggle selected removal
      </button>
      <button type="button" onClick={() => setValue("c")}>
        Select last option
      </button>
      <div dir={rtl ? "rtl" : "ltr"} data-testid="p3-direction">
        <StoryBlock
          title="Segmented browser measurements"
          details="Long/localized labels and parent-owned control state."
        >
          <Block>
            <Stack>
              <Picker
                aria-label="P3 Picker segments"
                variant="segmented"
                items={items}
                value={value}
                onChange={request}
                disabled={disabled}
              />
              <Block>
                <SegmentedControl
                  aria-label="P3 Segments"
                  distribution={fit ? "fit" : "fill"}
                  value={value}
                  onChange={request}
                  disabled={disabled}
                >
                  {items.map((item) => (
                    <SegmentedControl.Item key={item.value} value={item.value}>
                      {item.label}
                    </SegmentedControl.Item>
                  ))}
                </SegmentedControl>
              </Block>
              <Slider
                aria-label="P3 RTL Slider"
                value={0.25}
                onChange={(next) => setRequests((previous) => [...previous, String(next)])}
                disabled={disabled}
              />
              <Block>
                <Toggle
                  aria-label="P3 RTL Toggle"
                  checked={false}
                  onChange={(next) => setRequests((previous) => [...previous, String(next)])}
                  disabled={disabled}
                />
              </Block>
              <output data-testid="p3-requests">{JSON.stringify(requests)}</output>
            </Stack>
          </Block>
        </StoryBlock>
      </div>
      <StoryBlock title="Caller action labels" details="Date content and action strings have independent ownership.">
        <DatePicker
          formatters={consumerDateFormatters("fr-FR")}
          aria-label="P3 localized date"
          defaultValue={new Date(2021, 8, 23)}
          labels={{
            ...{
              previousMonth: "Mois précédent",
              nextMonth: "Mois suivant",
              monthAndYear: "Mois et année",
              month: "Mois",
              year: "Année",
            },
          }}
        />
      </StoryBlock>
    </Stack>
  )
}

export const P3ControlsContract: Story = { render: () => <P3ControlsFixture /> }

function BrightnessForm() {
  const labelId = useId()
  const initialBrightness = 50
  const [brightness, setBrightness] = useState(initialBrightness)
  const [saved, setSaved] = useState("")

  return (
    <form
      onReset={() => setBrightness(initialBrightness)}
      onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        setSaved(String(data.get("brightness")))
      }}
    >
      <p id={labelId}>Brightness</p>
      <Slider
        aria-labelledby={labelId}
        aria-valuetext={`${brightness} percent`}
        min={0}
        max={100}
        step={5}
        value={brightness}
        onChange={setBrightness}
      />
      <input type="hidden" name="brightness" value={brightness} />
      <p>Current brightness: {brightness}%</p>
      <Button aria-label="Reset" type="reset">
        Reset
      </Button>
      <Button aria-label="Save" type="submit">
        Save
      </Button>
      <output aria-live="polite">{saved ? `Saved brightness: ${saved}%` : ""}</output>
    </form>
  )
}

export const FormExample: Story = { render: () => <BrightnessForm /> }
