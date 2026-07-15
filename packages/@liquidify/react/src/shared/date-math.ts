/**
 * Pure calendar date-math helpers shared by DatePicker (LQ-738).
 *
 * Native `Date` only, no date library. Every helper operates on local Y/M/D
 * (via the `Date` constructor / getters, never the UTC variants), so results
 * are timezone-safe and immune to DST drift.
 */

/** The first day (local midnight) of `month` (0-indexed) in `year`. */
export function startOfMonth(year: number, month: number): Date {
  return new Date(year, month, 1)
}

/** The number of days in `month` (0-indexed) of `year` (handles leap Feb). */
export function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate()
}

/** The weekday (0 = Sunday … 6 = Saturday) of the 1st of `month` in `year`. */
export function firstWeekday(year: number, month: number): number {
  return new Date(year, month, 1).getDay()
}

/**
 * Build the fixed 6×7 month grid for `month` (0-indexed) in `year`: one
 * `Date` per in-month day, `null` for every leading/trailing pad slot. Always
 * 6 rows regardless of how many weeks the month actually spans, so the grid
 * geometry never reflows between months.
 *
 * `firstDayOfWeek` (0 = Sunday … 6 = Saturday, default `0`) rotates the column
 * order: the leading-pad count becomes the first weekday minus `firstDayOfWeek`,
 * modulo 7, so a Monday-first (`1`) calendar puts one fewer leading pad before a
 * Wednesday-start month than the Sunday-first default. Omitting the argument
 * preserves the historic Sunday-first grid exactly.
 */
export function buildMonthMatrix(year: number, month: number, firstDayOfWeek = 0): (Date | null)[][] {
  const total = daysInMonth(year, month)
  const offset = (firstWeekday(year, month) - firstDayOfWeek + 7) % 7
  const matrix: (Date | null)[][] = []
  let day = 1
  for (let week = 0; week < 6; week++) {
    const row: (Date | null)[] = []
    for (let col = 0; col < 7; col++) {
      const cellIndex = week * 7 + col
      row.push(cellIndex < offset || day > total ? null : new Date(year, month, day++))
    }
    matrix.push(row)
  }
  return matrix
}

/** Whether `a` and `b` fall on the same local calendar day. */
export function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

/**
 * Whether `d` is a usable calendar date rather than an Invalid Date (the
 * `NaN`-timestamp value `new Date("nonsense")` yields). DatePicker rejects
 * invalid `value`/`defaultValue`/`min`/`max` inputs so malformed data never
 * corrupts the grid's `NaN` arithmetic.
 */
export function isValidDate(d: Date): boolean {
  return !Number.isNaN(d.getTime())
}

/**
 * The local-midnight timestamp of `d`'s calendar day — the day-granular
 * ordinal DatePicker compares against `min`/`max` so a time-of-day component
 * never tips a boundary day in or out of range.
 */
export function dayOrdinal(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
}

/** `date` shifted by `n` days (negative moves backward); local Y/M/D arithmetic. */
export function addDays(date: Date, n: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + n)
}

/**
 * `date` shifted by `n` months (negative moves backward). When the target
 * month is shorter than `date`'s day-of-month, the result clamps to the
 * target month's last day (e.g. Jan 31 + 1 month → Feb 28/29), matching
 * `PageUp`/`PageDown`'s "keep the day, else clamp" contract.
 */
export function addMonths(date: Date, n: number): Date {
  const targetYear = date.getFullYear()
  const targetMonth = date.getMonth() + n
  const anchor = new Date(targetYear, targetMonth, 1)
  const clampedDay = Math.min(date.getDate(), daysInMonth(anchor.getFullYear(), anchor.getMonth()))
  return new Date(anchor.getFullYear(), anchor.getMonth(), clampedDay)
}
