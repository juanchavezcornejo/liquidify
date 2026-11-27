/**
 * The calendar grid's keyboard map, as pure data (LQ-738).
 *
 * The W3C APG date-picker grid binds eleven keys to three kinds of outcome:
 * move the roving stop to another day, page the visible month, or commit the
 * focused day. Which key means what is a fixed table with no component state
 * in it — only the currently focused day — so it lives here as a pure
 * `key → action` resolver rather than as a switch inside DatePicker, where it
 * would sit between the component's state and its effects and be reachable
 * only through a rendered grid.
 *
 * The component keeps every stateful half (what "move" does to `visibleMonth`,
 * what "select" does to the controlled triad); this module answers only what
 * the key *meant*. A key outside the map resolves to `null` — the component
 * then leaves the event alone, never calling `preventDefault`, so unmapped keys
 * still belong to the platform.
 */

import { addDays } from "./date-math"

/**
 * What a mapped calendar-grid key resolves to.
 *
 * - `"move"` — move the roving tabindex stop to `date` (which may fall in an
 *   adjacent month; the caller re-points `visibleMonth` when it does).
 * - `"page"` — page the visible month by `direction`, preserving the day-of-month
 *   where the target month is long enough (PageUp / PageDown).
 * - `"select"` — commit the currently focused day (Enter / Space).
 */
export type CalendarKeyAction =
  | { readonly kind: "move"; readonly date: Date }
  | { readonly kind: "page"; readonly direction: 1 | -1 }
  | { readonly kind: "select" }

/**
 * Resolve a `KeyboardEvent.key` against the calendar grid's key map.
 *
 * @param key - The event's `key` value.
 * @param focusedDay - The day currently holding the roving tabindex stop; every
 *   `"move"` action is computed relative to it.
 * @returns The action the key means, or `null` when the key is unmapped (the
 *   caller must then not consume the event).
 *
 * @remarks
 * `Home` / `End` move to the first / last day of the focused day's week using
 * the rendered week, using its resolved firstDayOfWeek (Sunday by default).
 */
export function resolveCalendarKey(key: string, focusedDay: Date, firstDayOfWeek = 0): CalendarKeyAction | null {
  switch (key) {
    case "ArrowLeft":
      return { kind: "move", date: addDays(focusedDay, -1) }
    case "ArrowRight":
      return { kind: "move", date: addDays(focusedDay, 1) }
    case "ArrowUp":
      return { kind: "move", date: addDays(focusedDay, -7) }
    case "ArrowDown":
      return { kind: "move", date: addDays(focusedDay, 7) }
    case "Home":
      return { kind: "move", date: addDays(focusedDay, -((focusedDay.getDay() - firstDayOfWeek + 7) % 7)) }
    case "End":
      return { kind: "move", date: addDays(focusedDay, 6 - ((focusedDay.getDay() - firstDayOfWeek + 7) % 7)) }
    case "PageUp":
      return { kind: "page", direction: -1 }
    case "PageDown":
      return { kind: "page", direction: 1 }
    case "Enter":
    case " ":
      return { kind: "select" }
    default:
      return null
  }
}
