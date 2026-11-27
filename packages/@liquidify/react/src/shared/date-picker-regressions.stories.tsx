"use client"

import { IncreaseContrast, Theme } from "@liquidify/glass"
import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { DatePicker } from "../components/date-picker/date-picker"

const Fixture = () => {
  const params = new URLSearchParams(location.search)
  const globals = params.get("globals") ?? ""
  const theme = globals.includes("labTheme:dark") ? "dark" : "light"
  const [value, setValue] = useState(new Date(2021, 8, 23))
  const [unavailable, setUnavailable] = useState(false)
  const [count, setCount] = useState(0)
  const controlled = params.get("ownership") !== "uncontrolled"
  const reject = params.get("ownership") === "reject"
  const translated = params.get("translated") === "true"
  const firstDayOfWeek = Number(params.get("firstDay") ?? 1) as 0 | 1 | 2 | 3 | 4 | 5 | 6
  const bounds = params.get("bounds") !== "false"
  return (
    <Theme type={theme}>
      <IncreaseContrast level={params.get("contrast") === "on" ? "on" : "off"}>
        <main
          style={{
            padding: "1rem",
            background: "Canvas",
            color: "CanvasText",
            colorScheme: theme,
            minHeight: "100vh",
            boxSizing: "border-box",
          }}
        >
          <h1>DatePicker regression fixture</h1>
          <button type="button" onClick={() => setUnavailable(!unavailable)}>
            Toggle available month
          </button>
          <button type="button">Outside</button>
          <div
            dir={params.get("dir") ?? "ltr"}
            style={{ width: params.get("narrow") === "true" ? "15rem" : "100%", maxWidth: "100%" }}
          >
            <DatePicker
              aria-label="Due date"
              {...(controlled ? { value } : { defaultValue: new Date(2021, 8, 23) })}
              onChange={(next) => {
                setCount((c) => c + 1)
                if (!reject) setValue(next)
              }}
              min={bounds ? (unavailable ? new Date(2021, 9, 1) : new Date(2021, 8, 20)) : undefined}
              max={bounds && !unavailable ? new Date(2021, 8, 25) : undefined}
              firstDayOfWeek={firstDayOfWeek}
              labels={
                translated
                  ? {
                      previousMonth: "Mois précédent",
                      nextMonth: "Mois suivant",
                      monthAndYear: "Mois et année",
                      month: "Mois",
                      year: "Année",
                    }
                  : undefined
              }
              formatters={
                translated
                  ? {
                      monthYearLabel: (year, month) => `mois personnalisé particulièrement long ${month + 1} / ${year}`,
                      weekdayAbbr: (day) => `j${day}`,
                      weekdayLong: (day) => `jour complet ${day}`,
                      fullDateLabel: (date) => `date complète ${date.getDate()}`,
                      dayLabel: (date) => `${date.getDate()}`,
                      monthName: (month, year) => `mois ${month + 1} de ${year}`,
                      yearLabel: (year) => `année ${year}`,
                    }
                  : undefined
              }
            />
          </div>
          <output data-testid="date-value">{value.getDate()}</output>
          <output data-testid="date-callbacks">{count}</output>
        </main>
      </IncreaseContrast>
    </Theme>
  )
}
const meta = { title: "Internal/DatePicker regressions", component: Fixture } satisfies Meta<typeof Fixture>
export default meta
export const Default: StoryObj<typeof meta> = {}
