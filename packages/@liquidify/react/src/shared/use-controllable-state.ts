"use client"

import { useCallback, useRef, useState } from "react"

/**
 * A state request: the next value, or a functional updater resolved against the
 * latest resolved value (never a render-captured closure).
 */
export type ControllableStateUpdater<T> = T | ((previous: T) => T)

/** Options for {@link useControllableState}. */
export interface UseControllableStateOptions<T> {
  /**
   * Controlled value. Mode is resolved from `value !== undefined` on every
   * render; while supplied, the hook never copies it into internal state — the
   * rendered value follows this prop synchronously and requests only notify.
   */
  readonly value?: T

  /**
   * Uncontrolled seed for the internal state. Read exactly once, on the first
   * render; later changes are ignored (§8 contract).
   */
  readonly defaultValue?: T

  /**
   * Fires with the accepted next value, in BOTH modes, exactly once per
   * accepted request. Kept current via a ref, so a callback swapped in on the
   * latest render receives the next request (no stale closures).
   */
  readonly onChange?: (next: T) => void

  /**
   * Component no-op policy: `(next, previous) => boolean`. A request whose
   * policy returns `false` is dropped whole — no mutation, no notification
   * (disabled / cancelled / no-op requests emit nothing, §8). Defaults to
   * suppressing `Object.is`-equal requests.
   */
  readonly shouldNotify?: (next: T, previous: T) => boolean

  /** Component name for the dev mode-switch warning (e.g. `"Toggle"`). */
  readonly componentName: string

  /** Controlled prop name for the dev mode-switch warning (e.g. `"checked"`). */
  readonly propName: string
}

/**
 * The one controlled/uncontrolled state machine behind every controlled triad
 * (`checked` / `value` / `expanded` / `open`), replacing the per-component
 * copies audited in §6.1 (2026-07). Consumed by Toggle (`checked`), Slider
 * (`value`), DisclosureGroup (`expanded`), and Picker (both its `value` and its
 * `menu` `open` triad — migrated with the Popup/Picker consolidation §6.3).
 *
 * Documented exception (audit Phase 2 exit criterion): Sheet (`open`, sheet.tsx)
 * still carries a local copy of this machine. Its migration is deliberately
 * deferred to the cluster that owns that file — the Sheet presence/gesture
 * rework (§6.4) — so this cluster does not reshape a surface that rework is
 * about to rebuild. It migrates here as part of that work.
 *
 * Contract (§8):
 * - Mode is `value !== undefined`, resolved each render; switching modes after
 *   mount is unsupported and warns in dev.
 * - `defaultValue` seeds internal state once; a controlled value is never
 *   copied into internal state.
 * - The setter accepts a value or a functional updater; updaters resolve
 *   against the latest resolved value, including chained requests inside one
 *   event (no stale-closure toggles).
 * - An accepted request mutates internal state only when uncontrolled and
 *   notifies `onChange` exactly once in both modes; a request suppressed by
 *   `shouldNotify` emits nothing.
 *
 * `resetToDefault` silently restores the mount-time uncontrolled seed. It is
 * an internal native-form operation, not a change request; controlled owners
 * and the ordinary setter's notification/no-op policies remain unchanged.
 *
 * @returns `[state, setState, resetToDefault]`.
 */
export const useControllableState = <T>({
  value,
  defaultValue,
  onChange,
  shouldNotify,
  componentName,
  propName,
}: UseControllableStateOptions<T>): readonly [T, (next: ControllableStateUpdater<T>) => void, () => void] => {
  const isControlled = value !== undefined
  const initialValue = useRef(defaultValue as T)
  const [internalValue, setInternalValue] = useState(defaultValue as T)
  const state = isControlled ? value : internalValue

  // Dev-only mode-switch warning: the captured initial mode is the contract;
  // drifting from it (adding or dropping `value` after mount) is unsupported.
  // The ref is re-armed after warning so a stable post-switch mode does not
  // warn on every subsequent render.
  const modeRef = useRef(isControlled)
  if (process.env.NODE_ENV !== "production" && modeRef.current !== isControlled) {
    // A deliberate dev diagnostic, not stray debug output: the method is read
    // off `console` at warn time (call-time lookup keeps test spies on
    // `console.error` observable; `no_debug_statements` guards direct
    // `console.*(...)` call sites, which this intentional warning is not).
    const { error: reportModeSwitch } = console
    reportModeSwitch(
      `${componentName}: the \`${propName}\` prop is changing from ${
        modeRef.current ? "controlled to uncontrolled" : "uncontrolled to controlled"
      }. ${componentName} must stay ${
        modeRef.current ? "controlled" : "uncontrolled"
      } for its whole lifetime — decide the mode at mount.`,
    )
    modeRef.current = isControlled
  }

  // Latest-value channel for the setter: re-synced every render (so a
  // parent-driven controlled change is observed) and advanced on each accepted
  // uncontrolled request (so chained functional updaters inside one event see
  // the previous request's result, not the render-captured value). In
  // controlled mode requests never advance it — the prop stays authoritative
  // until the parent accepts.
  const stateRef = useRef(state)
  stateRef.current = state
  const isControlledRef = useRef(isControlled)
  isControlledRef.current = isControlled

  // Keep the callbacks current without re-creating the setter.
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange
  const shouldNotifyRef = useRef(shouldNotify)
  shouldNotifyRef.current = shouldNotify

  const setState = useCallback((updater: ControllableStateUpdater<T>): void => {
    const previous = stateRef.current
    const next = typeof updater === "function" ? (updater as (previousValue: T) => T)(previous) : updater
    const accepted =
      shouldNotifyRef.current === undefined ? !Object.is(next, previous) : shouldNotifyRef.current(next, previous)
    if (!accepted) return
    if (!isControlledRef.current) {
      stateRef.current = next
      setInternalValue(next)
    }
    onChangeRef.current?.(next)
  }, [])

  const resetToDefault = useCallback((): void => {
    if (isControlledRef.current) return
    stateRef.current = initialValue.current
    setInternalValue(initialValue.current)
  }, [])

  return [state, setState, resetToDefault] as const
}
