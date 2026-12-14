"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Icon } from "../../icon"
import { Block, Caption, Grid, Row, Stack, StoryBlock } from "../../story-kit"
import { Picker, type PickerItem, type PickerPlacement, type PickerVariant } from "./picker"

/** Three-option fixture matching the iOS simulator reference screens. */
const ITEMS: PickerItem[] = [
  { value: "one", label: "One" },
  { value: "two", label: "Two" },
  { value: "three", label: "Three" },
]

/** Long numeric fixture so the wheel drum's depth falloff is visible. */
const WHEEL_ITEMS: PickerItem[] = Array.from({ length: 30 }, (_, n) => ({
  value: String(n),
  label: String(n),
}))

/** Month fixture for the flexible-size wheel demo. */
const MONTHS: PickerItem[] = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
].map((m) => ({ value: m.toLowerCase(), label: m }))

/** Segmented fixtures — the segmented style IS a SegmentedControl, so these mirror
 *  the SegmentedControl story counts (2 / 3 / 5 + icon-only). */
const SEGMENTED_2: PickerItem[] = [
  { value: "on", label: "On" },
  { value: "off", label: "Off" },
]
const SEGMENTED_3: PickerItem[] = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
]
const SEGMENTED_5: PickerItem[] = [
  { value: "1", label: "1" },
  { value: "2", label: "2" },
  { value: "3", label: "3" },
  { value: "4", label: "4" },
  { value: "5", label: "5" },
]
/** radioGroup fixtures — a short vertical single-select list (the iOS
 *  checkmark-row idiom); the three-item shape the e2e matrix asserts. */
const RADIO_ITEMS: PickerItem[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
]
const RADIO_WITH_DISABLED: PickerItem[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium", disabled: true },
  { value: "high", label: "High" },
]

// Icon-only segments — accessible name via aria-label on the Icon (mirrors the
// SegmentedControl ICONS fixture).
const SEGMENTED_ICONS: PickerItem[] = [
  { value: "list", label: <Icon name="list-bullet" aria-label="List" aria-hidden={undefined} /> },
  { value: "grid", label: <Icon name="square-grid-2x2" aria-label="Grid" aria-hidden={undefined} /> },
  { value: "rows", label: <Icon name="rectangle-grid-1x2" aria-label="Rows" aria-hidden={undefined} /> },
]

const meta = {
  title: "Controls/Picker",
  component: Picker,
  args: { "aria-label": "Choice", items: ITEMS },
  argTypes: {
    value: { control: "text" },
    defaultValue: { control: "text" },
    disabled: { control: "boolean" },
  },
} satisfies Meta<typeof Picker>

export default meta

type Story = StoryObj<typeof meta>

function MenuPicker({
  label,
  placement,
  disabled,
}: {
  label: string
  placement?: PickerPlacement
  disabled?: boolean
}) {
  const [value, setValue] = useState("two")
  return (
    <Picker
      aria-label={`${label}, ${ITEMS.find((item) => item.value === value)?.label}`}
      items={ITEMS}
      placement={placement}
      disabled={disabled}
      value={value}
      onChange={setValue}
    />
  )
}

// A controlled, live example — owns its own selected-value state so `value` +
// `onChange` drive the menu selection from a real gesture, not a fixed
// defaultValue snapshot.
const LivePicker = () => {
  const [value, setValue] = useState("two")
  return (
    <Stack gap="var(--lq-space-8)" align="center">
      <Picker
        aria-label={`Controlled choice, ${ITEMS.find((item) => item.value === value)?.label}`}
        items={ITEMS}
        value={value}
        onChange={setValue}
      />
      <Caption>{value}</Caption>
    </Stack>
  )
}

/**
 * Default — the menu Picker as a borderless Button: the current value plus a
 * trailing up/down arrows icon. Clicking blooms the frosted-glass listbox open
 * (the Motion "Bloom" animation); selecting, Escape, or an outside click
 * blooms it back closed.
 */
export const Default: Story = {
  render: () => (
    // No wrapper styling: layout and prose come only from the sanctioned
    // story-kit primitives (ADR-0020). Full-width sections use Block so
    // controls reveal their own fill behaviour against the container.
    <Stack>
      <StoryBlock
        title="Styles"
        details="Menu picker renders as a borderless trigger — click to bloom the frosted-glass listbox; disabled dims the trigger and blocks interaction."
      >
        <Row gap="var(--lq-space-16)">
          <Stack gap="var(--lq-space-8)" align="center">
            <MenuPicker label="Choice" />
            <Caption>menu</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <MenuPicker label="Disabled choice" disabled />
            <Caption>disabled</Caption>
          </Stack>
        </Row>
      </StoryBlock>

      <StoryBlock
        title="Wheel"
        details="Drum wheel with depth-falloff fade rows and a centred selection pill; default fills parent width, flexible adopts explicit token dimensions."
      >
        <Block>
          <Stack gap="var(--lq-space-24)">
            <Stack gap="var(--lq-space-8)">
              <Picker aria-label="Number" items={WHEEL_ITEMS} variant="wheel" defaultValue="13" />
              <Caption>number · 5-row drum (default)</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Block
                width="calc(var(--lq-space-56) * 5)"
                vars={{ "--lq-picker-wheel-h": "calc(var(--lq-space-56) * 7)" }}
              >
                <Picker aria-label="Month" items={MONTHS} variant="wheel" defaultValue="may" />
              </Block>
              <Caption>month · 7-row flexible height</Caption>
            </Stack>
          </Stack>
        </Block>
      </StoryBlock>

      <StoryBlock
        title="Segmented"
        details="Segmented style renders as a SegmentedControl — same glass track, magnifier indicator, and glide motion driven through Picker."
      >
        <Block>
          <Stack gap="var(--lq-space-12)">
            <Stack gap="var(--lq-space-8)">
              <Picker aria-label="On Off" items={SEGMENTED_2} variant="segmented" defaultValue="on" />
              <Caption>2 segments</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Picker aria-label="Period" items={SEGMENTED_3} variant="segmented" defaultValue="week" />
              <Caption>3 segments</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Picker aria-label="One to five" items={SEGMENTED_5} variant="segmented" defaultValue="3" />
              <Caption>5 segments</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Picker aria-label="View" items={SEGMENTED_ICONS} variant="segmented" />
              <Caption>icon-only</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Picker
                aria-label="Disabled segmented"
                items={SEGMENTED_3}
                variant="segmented"
                defaultValue="week"
                disabled
              />
              <Caption>disabled</Caption>
            </Stack>
          </Stack>
        </Block>
      </StoryBlock>

      <StoryBlock
        title="Roles"
        details="radioGroup style — a flat vertical stack of native-radio rows with a trailing checkmark on the selected row and hairline dividers (the iOS checkmark-row idiom). No glass, no moving element; disabled dims a row or the whole group."
      >
        <Block>
          <Stack gap="var(--lq-space-24)">
            <Stack gap="var(--lq-space-8)">
              <Picker aria-label="Priority" items={RADIO_ITEMS} variant="radioGroup" defaultValue="low" />
              <Caption>radio group</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Picker
                aria-label="Priority with disabled row"
                items={RADIO_WITH_DISABLED}
                variant="radioGroup"
                defaultValue="low"
              />
              <Caption>item disabled</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)">
              <Picker
                aria-label="Disabled priority"
                items={RADIO_ITEMS}
                variant="radioGroup"
                defaultValue="low"
                disabled
              />
              <Caption>disabled</Caption>
            </Stack>
          </Stack>
        </Block>
      </StoryBlock>

      <StoryBlock
        title="Layout"
        details="Four placement corners — the menu anchors to its matching trigger corner (top-* opens below, bottom-* above, aligned to the left/right trigger edge) and blooms away from it."
      >
        <Block pad="calc(var(--lq-space-56) * 2)">
          <Grid cols={2} gap="calc(var(--lq-space-56) * 3)">
            <Stack gap="var(--lq-space-8)" align="center">
              <MenuPicker label="Bottom-right anchor" placement="bottom-right" />
              <Caption>bottom-right</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)" align="center">
              <MenuPicker label="Bottom-left anchor" placement="bottom-left" />
              <Caption>bottom-left</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)" align="center">
              <MenuPicker label="Top-right anchor" placement="top-right" />
              <Caption>top-right</Caption>
            </Stack>
            <Stack gap="var(--lq-space-8)" align="center">
              <MenuPicker label="Top-left anchor" placement="top-left" />
              <Caption>top-left</Caption>
            </Stack>
          </Grid>
        </Block>
      </StoryBlock>

      <StoryBlock
        title="Controlled"
        details="A live, controlled menu picker — value + onChange round-trip through parent state; the caption mirrors the committed value."
      >
        <LivePicker />
      </StoryBlock>
    </Stack>
  ),
}

const FocusFallbackPicker = ({ variant }: { variant: PickerVariant }) => {
  const [requests, setRequests] = useState<string[]>([])
  return (
    <Stack>
      <Picker
        aria-label={variant === "menu" ? "Fallback choice, Two" : "Fallback choice"}
        items={ITEMS.map((item) => ({ ...item, disabled: item.value === "two" }))}
        variant={variant}
        value="two"
        onChange={(next) => setRequests((previous) => [...previous, next])}
      />
      <Caption>{`requests: ${requests.join(", ") || "none"}`}</Caption>
    </Stack>
  )
}

/** The controlled selection stays disabled while focus has an enabled entry. */
export const FocusFallback: Story = {
  render: () => <FocusFallbackPicker variant="menu" />,
}

export const FocusFallbackSegmented: Story = { render: () => <FocusFallbackPicker variant="segmented" /> }
export const FocusFallbackRadioGroup: Story = { render: () => <FocusFallbackPicker variant="radioGroup" /> }
export const FocusFallbackWheel: Story = { render: () => <FocusFallbackPicker variant="wheel" /> }
