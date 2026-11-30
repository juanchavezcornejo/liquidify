"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { type ReactElement, useEffect, useRef, useState } from "react"
import { Caption, Row, Stack, StoryBlock } from "../../story-kit"
import { DatePicker } from "./date-picker"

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

// Deterministic reference date — the reference screenshot's month + selection
// (September 23, 2021). Never `new Date()` in a story: visual-parity grading
// (`/check-component`) needs a fixed render, not today's real date.
const SEP_23_2021 = new Date(2021, 8, 23)

// Demo-only wrapper (dev tooling, not shipped component code): focuses the
// roving-tabindex day cell after mount so the "focused" cell in the States &
// Content section renders its real :focus-visible ring, not a simulated one.
const FocusedDatePicker = (): ReactElement => {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus()
  }, [])
  return (
    <DatePicker
      labels={{
        previousMonth: "Previous month",
        nextMonth: "Next month",
        monthAndYear: "Month and year",
        month: "Month",
        year: "Year",
      }}
      formatters={consumerDateFormatters()}
      aria-label="Focused example"
      defaultValue={SEP_23_2021}
      ref={ref}
    />
  )
}

// Demo-only wrapper: clicks the header's month/year DisclosureGroup open on
// mount, so the disclosed month + year wheel selector renders for visual
// review without a user interaction (mirrors FocusedDatePicker above).
const ExpandedDatePicker = (): ReactElement => {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.querySelector<HTMLButtonElement>(".lq-disclosure-group-header")?.click()
  }, [])
  return (
    <DatePicker
      labels={{
        previousMonth: "Previous month",
        nextMonth: "Next month",
        monthAndYear: "Month and year",
        month: "Month",
        year: "Year",
      }}
      formatters={consumerDateFormatters()}
      aria-label="Expanded example"
      defaultValue={SEP_23_2021}
      ref={ref}
    />
  )
}

// A controlled, live example — owns its own selected-date state so `value` +
// `onChange` drive the day-cell selection from a real gesture, not a fixed
// defaultValue snapshot.
const LiveDatePicker = (): ReactElement => {
  const [date, setDate] = useState(SEP_23_2021)
  return (
    <Stack gap="var(--lq-space-8)" align="center">
      <DatePicker
        labels={{
          previousMonth: "Previous month",
          nextMonth: "Next month",
          monthAndYear: "Month and year",
          month: "Month",
          year: "Year",
        }}
        formatters={consumerDateFormatters()}
        aria-label="Controlled example"
        value={date}
        onChange={setDate}
      />
      <Caption>{date.toDateString()}</Caption>
    </Stack>
  )
}

const meta = {
  title: "Controls/DatePicker",
  component: DatePicker,
  args: {
    labels: {
      previousMonth: "Previous month",
      nextMonth: "Next month",
      monthAndYear: "Month and year",
      month: "Month",
      year: "Year",
    },
    formatters: consumerDateFormatters(),
    "aria-label": "Due date",
    defaultValue: SEP_23_2021,
  },
  argTypes: {
    disabled: { control: "boolean" },
  },
} satisfies Meta<typeof DatePicker>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    // No wrapper styling: the page renders DatePickers 1:1 with the engine;
    // layout and prose come only from the sanctioned story-kit primitives
    // (ADR-0020).
    <Stack>
      <StoryBlock
        title="Styles"
        details="The .graphical month-grid calendar pinned to the reference screenshot's month — September 2021, day 23 selected."
      >
        <DatePicker
          labels={{
            previousMonth: "Previous month",
            nextMonth: "Next month",
            monthAndYear: "Month and year",
            month: "Month",
            year: "Year",
          }}
          formatters={consumerDateFormatters()}
          aria-label="Due date"
          defaultValue={SEP_23_2021}
        />
      </StoryBlock>

      <StoryBlock
        title="States & Content"
        details="Four control states — default (idle), focused (a day cell showing the :focus-visible ring), expanded (the header's month/year wheel disclosure open), and disabled."
      >
        <Row gap="var(--lq-space-24)">
          <Stack gap="var(--lq-space-8)" align="center">
            <DatePicker
              labels={{
                previousMonth: "Previous month",
                nextMonth: "Next month",
                monthAndYear: "Month and year",
                month: "Month",
                year: "Year",
              }}
              formatters={consumerDateFormatters()}
              aria-label="Default example"
              defaultValue={SEP_23_2021}
            />
            <Caption>default</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <FocusedDatePicker />
            <Caption>focused</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <ExpandedDatePicker />
            <Caption>expanded</Caption>
          </Stack>
          <Stack gap="var(--lq-space-8)" align="center">
            <DatePicker
              labels={{
                previousMonth: "Previous month",
                nextMonth: "Next month",
                monthAndYear: "Month and year",
                month: "Month",
                year: "Year",
              }}
              formatters={consumerDateFormatters()}
              aria-label="Disabled example"
              defaultValue={SEP_23_2021}
              disabled
            />
            <Caption>disabled</Caption>
          </Stack>
        </Row>
      </StoryBlock>

      <StoryBlock
        title="Controlled"
        details="A live, controlled calendar — value + onChange round-trip through parent state; the caption mirrors the committed date."
      >
        <LiveDatePicker />
      </StoryBlock>
    </Stack>
  ),
}
