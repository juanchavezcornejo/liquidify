"use client"

/**
 * Locale-aware calendar formatting for {@link DatePicker} (LQ-747 Phase 3).
 *
 * DatePicker's month/weekday/day text was hard-coded English + Sunday-first
 * (audit §7 P2). This shared factory resolves a component's `locale` /
 * `firstDayOfWeek` / `calendar` inputs into a bundle of `Intl`-driven
 * formatters, so names and numerals localize while the DEFAULT (all three
 * omitted) reproduces the historic `en-US` / Sunday-first output byte-for-byte:
 * `"September 2021"`, `"SUN"` / `"Sunday"`, `"23 September 2021"`, `"2021"`.
 *
 * Extracted to `shared/` (never inlined in the component) so the localization
 * surface is a single reusable primitive and the component source stays under
 * its LOC ceiling — the same posture as `shared/date-math`.
 */

/** The `locale` / `firstDayOfWeek` / `calendar` inputs a calendar surface exposes. */
export interface CalendarLocaleOptions {
  /** BCP-47 locale tag driving `Intl` names + numerals; `undefined` → `"en-US"`. */
  readonly locale?: string
  /** First weekday column (0 = Sunday … 6 = Saturday); `undefined` derives from `locale`, else `0`. */
  readonly firstDayOfWeek?: number
  /** `Intl` calendar id; `undefined` derives from `locale`, else `"gregory"`. */
  readonly calendar?: string
}

/** The resolved, memo-friendly bundle of formatters {@link resolveCalendarFormat} returns. */
export interface CalendarFormat {
  /** The resolved first weekday column (0 = Sunday … 6 = Saturday). */
  readonly firstDayOfWeek: number
  /** The header/grid label, e.g. `"September 2021"`. */
  readonly monthYearLabel: (year: number, month: number) => string
  /** A day cell's full accessible name, e.g. `"23 September 2021"` (localized order; historic day · month · year when locale is omitted). */
  readonly fullDateLabel: (d: Date) => string
  /** The full weekday name for a 0 = Sunday … 6 = Saturday index, e.g. `"Sunday"`. */
  readonly weekdayLong: (weekday: number) => string
  /** The uppercased abbreviated weekday for a 0 = Sunday … 6 index, e.g. `"SUN"`. */
  readonly weekdayAbbr: (weekday: number) => string
  /** The full month name for a 0-indexed month, e.g. `"September"`. */
  readonly monthName: (month: number) => string
  /** A locale-numeral-formatted integer with no grouping separators, e.g. `"2021"`. */
  readonly formatNumber: (n: number) => string
}

// A known Sunday (2021-01-03) so `weekday + N days` addresses each weekday
// deterministically, independent of the run date.
const refWeekday = (weekday: number): Date => new Date(2021, 0, 3 + weekday)

// `firstDay` is 1 = Monday … 7 = Sunday; `% 7` maps it to the 0 = Sunday …
// 6 = Saturday convention DatePicker's grid uses. The week data is exposed as
// the `getWeekInfo()` method on newer V8 (Node ≥ 24) but as the `weekInfo`
// accessor on older V8 (Node 22, the CI floor) — read whichever is present so
// locale-derived first-day works across the supported Node range. When neither
// exists (very old runtimes) fall back to Sunday.
const deriveFirstDay = (locale: string): number => {
  const loc = new Intl.Locale(locale) as Intl.Locale & {
    getWeekInfo?: () => { firstDay: number }
    weekInfo?: { firstDay: number }
  }
  const info = loc.getWeekInfo?.() ?? loc.weekInfo
  return info ? info.firstDay % 7 : 0
}

const deriveCalendar = (locale?: string): string =>
  (locale === undefined ? undefined : new Intl.Locale(locale).calendar) ?? "gregory"

/**
 * Resolve the localization inputs into a {@link CalendarFormat} bundle. Build
 * once per (`locale`, `firstDayOfWeek`, `calendar`) tuple (the caller memoizes)
 * — each accessor is a thin `Intl` `.format(…)` over a pre-built formatter.
 */
export const resolveCalendarFormat = ({ locale, firstDayOfWeek, calendar }: CalendarLocaleOptions): CalendarFormat => {
  const resolvedLocale = locale ?? "en-US"
  const resolvedCalendar = calendar ?? deriveCalendar(locale)
  const resolvedFirstDay = firstDayOfWeek ?? (locale === undefined ? 0 : deriveFirstDay(locale))

  const monthYearFmt = new Intl.DateTimeFormat(resolvedLocale, {
    month: "long",
    year: "numeric",
    calendar: resolvedCalendar,
  })
  const fullDateFmt = new Intl.DateTimeFormat(locale === undefined ? "en-GB" : resolvedLocale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    calendar: resolvedCalendar,
  })
  const monthFmt = new Intl.DateTimeFormat(resolvedLocale, { month: "long", calendar: resolvedCalendar })
  const weekdayLongFmt = new Intl.DateTimeFormat(resolvedLocale, { weekday: "long", calendar: resolvedCalendar })
  const weekdayShortFmt = new Intl.DateTimeFormat(resolvedLocale, { weekday: "short", calendar: resolvedCalendar })
  const numberFmt = new Intl.NumberFormat(resolvedLocale, { useGrouping: false })

  return {
    firstDayOfWeek: resolvedFirstDay,
    monthYearLabel: (year, month) => monthYearFmt.format(new Date(year, month, 1)),
    fullDateLabel: (d) => fullDateFmt.format(d),
    weekdayLong: (weekday) => weekdayLongFmt.format(refWeekday(weekday)),
    weekdayAbbr: (weekday) => weekdayShortFmt.format(refWeekday(weekday)).toLocaleUpperCase(resolvedLocale),
    monthName: (month) => monthFmt.format(new Date(2021, month, 1)),
    formatNumber: (n) => numberFmt.format(n),
  }
}
