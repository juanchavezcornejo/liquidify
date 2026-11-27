"use client"

/**
 * useLongPress — the shared open-gesture hook of the `@liquidify/react`
 * package (LQ-721).
 *
 * ContextMenu's three independent open gestures — a pointer hold (~500ms,
 * cancelled by movement past a small deadzone), the native `contextmenu`
 * (right-click) event, and a keyboard activation (`Enter` / `Space` /
 * `ContextMenu` key) — collapse into one hook so the component only spreads
 * the returned handlers onto its trigger element and reads `armed` for the
 * press-scale animation. Lives at `src/shared/`, NOT under
 * `components/<name>/`, so the five-file `component_files` convention does
 * not apply — a building block, like Popup / Overlay / Thumb.
 *
 * @remarks
 * - The pointer-hold timer and the deadzone origin are cleared on
 *   `pointerup` / `pointercancel` / unmount, and reset on every fresh
 *   `pointerdown` — so a cancelled hold never lingers into the next gesture.
 * - `contextmenu` and the keyboard keys call `onOpen` directly (no
 *   perceptible hold): the spec's `armed → open` transition for those two
 *   paths collapses to a single tick, which the caller's own `resolvedOpen`
 *   state supersedes on the next render regardless.
 * - `LONG_PRESS_DURATION_MS` / `LONG_PRESS_DEADZONE_PX` are the hook's JS-side
 *   timing constants; `styles.css` mirrors the duration in
 *   `--lq-context-menu-press-duration` for the press-arm CSS transition (the
 *   two are not runtime-linked, so keep them numerically in sync by hand).
 *
 * @example
 * ```tsx
 * const longPress = useLongPress(() => setOpen(true))
 * <span data-state={armed ? "armed" : undefined} {...longPress.handlers} />
 * ```
 */
import { type KeyboardEvent, type MouseEvent, type PointerEvent, useCallback, useEffect, useRef, useState } from "react"

/** The pointer-hold threshold that opens the menu (~500ms, ADR-0003 §Tokens). */
export const LONG_PRESS_DURATION_MS = 500

/** Pointer movement past this radius (px) before the threshold cancels the hold. */
export const LONG_PRESS_DEADZONE_PX = 10

/** The keyboard keys that open the menu immediately (no hold). */
const OPEN_KEYS = new Set(["Enter", " ", "Spacebar", "ContextMenu"])

/** Spreadable handlers {@link useLongPress} returns for the trigger element. */
export interface LongPressHandlers {
  /** Consume the source click belonging to an already completed pointer hold. */
  readonly onClickCapture: (e: MouseEvent) => void
  readonly onPointerDown: (e: PointerEvent) => void
  readonly onPointerMove: (e: PointerEvent) => void
  readonly onPointerUp: (e: PointerEvent) => void
  readonly onPointerCancel: (e: PointerEvent) => void
  readonly onContextMenu: (e: MouseEvent) => void
  readonly onKeyDown: (e: KeyboardEvent) => void
}

/** Return value of {@link useLongPress}. */
export interface UseLongPressResult {
  /** `true` while a pointer hold is in progress, before the threshold elapses. */
  readonly armed: boolean
  /** Spread onto the trigger element. */
  readonly handlers: LongPressHandlers
}

/**
 * Wire the three ContextMenu open gestures onto a trigger element. Calls
 * `onOpen` exactly once per completed gesture; never calls it for a hold
 * cancelled by release or deadzone movement.
 */
export function useLongPress(onOpen: () => void): UseLongPressResult {
  const [armed, setArmed] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const originRef = useRef<{ x: number; y: number } | null>(null)
  // The pointerId currently holding — distinguishes "my" pointer's up/move/
  // cancel from a stray second pointer (a second finger, etc.) so it can
  // never cancel or complete a hold it didn't arm.
  const pointerIdRef = useRef<number | null>(null)
  const consumedPointerRef = useRef<number | null>(null)
  const removeListenersRef = useRef<(() => void) | null>(null)
  const onOpenRef = useRef(onOpen)
  useEffect(() => {
    onOpenRef.current = onOpen
  }, [onOpen])

  const clearHold = useCallback((): void => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    originRef.current = null
    pointerIdRef.current = null
    removeListenersRef.current?.()
    removeListenersRef.current = null
    setArmed(false)
  }, [])

  // Unmounting mid-hold must not fire `onOpen` on a gone component.
  useEffect(
    () => () => {
      clearHold()
      consumedPointerRef.current = null
    },
    [clearHold],
  )

  const onPointerDown = useCallback(
    (e: PointerEvent): void => {
      consumedPointerRef.current = null
      // Only the primary button/touch arms the hold — a middle/secondary
      // click has no `contextmenu` event to rescue it, so it must never arm.
      // Touch/pen pointerdown events (and some synthetic test events) carry
      // no `button` at all, which the Pointer Events spec's own default (0)
      // treats as primary — only a defined non-zero value is a real
      // secondary/middle click.
      if (e.button != null && e.button !== 0) return
      if (e.defaultPrevented) return
      // A fresh pointerdown always clears any pending timer from a prior
      // pointer first — an orphaned timer can never outlive it and fire
      // `onOpen` after this pointer's own release or the component's unmount.
      clearHold()
      pointerIdRef.current = e.pointerId
      originRef.current = { x: e.clientX, y: e.clientY }
      setArmed(true)
      // Observe the armed pointer even after it leaves the source. Pointer
      // capture would retarget native child clicks, so use scoped listeners.
      const owner = e.currentTarget.ownerDocument
      const move = (event: globalThis.PointerEvent): void => {
        if (pointerIdRef.current !== event.pointerId || originRef.current === null) return
        const { x, y } = originRef.current
        if (Math.hypot(event.clientX - x, event.clientY - y) > LONG_PRESS_DEADZONE_PX) clearHold()
      }
      const up = (event: globalThis.PointerEvent): void => {
        if (pointerIdRef.current === event.pointerId) clearHold()
      }
      const cancel = (event: globalThis.PointerEvent): void => {
        if (pointerIdRef.current !== event.pointerId) return
        consumedPointerRef.current = null
        clearHold()
      }
      owner.addEventListener("pointermove", move, true)
      owner.addEventListener("pointerup", up, true)
      owner.addEventListener("pointercancel", cancel, true)
      removeListenersRef.current = () => {
        owner.removeEventListener("pointermove", move, true)
        owner.removeEventListener("pointerup", up, true)
        owner.removeEventListener("pointercancel", cancel, true)
      }
      timerRef.current = setTimeout(() => {
        timerRef.current = null
        originRef.current = null
        consumedPointerRef.current = pointerIdRef.current
        setArmed(false)
        onOpenRef.current()
      }, LONG_PRESS_DURATION_MS)
    },
    [clearHold],
  )

  const onClickCapture = useCallback(
    (e: MouseEvent): void => {
      if (consumedPointerRef.current === null || e.detail === 0) return
      const pointer = e.nativeEvent as globalThis.MouseEvent & { pointerId?: number }
      if (pointer.pointerId !== undefined && pointer.pointerId !== consumedPointerRef.current) return
      consumedPointerRef.current = null
      clearHold()
      e.preventDefault()
      e.stopPropagation()
    },
    [clearHold],
  )

  const onPointerMove = useCallback(
    (e: PointerEvent): void => {
      if (pointerIdRef.current !== e.pointerId) return
      const origin = originRef.current
      if (origin === null) return
      const dx = e.clientX - origin.x
      const dy = e.clientY - origin.y
      if (Math.hypot(dx, dy) > LONG_PRESS_DEADZONE_PX) clearHold()
    },
    [clearHold],
  )

  const onPointerUp = useCallback(
    (e: PointerEvent): void => {
      if (pointerIdRef.current !== e.pointerId) return
      clearHold()
    },
    [clearHold],
  )

  const onPointerCancel = useCallback(
    (e: PointerEvent): void => {
      if (pointerIdRef.current !== e.pointerId) return
      clearHold()
    },
    [clearHold],
  )

  const onContextMenu = useCallback(
    (e: MouseEvent): void => {
      e.preventDefault()
      // Touch platforms may emit contextmenu after the hold already opened.
      const completed = consumedPointerRef.current !== null
      if (!completed) {
        clearHold()
        onOpenRef.current()
      }
    },
    [clearHold],
  )

  const onKeyDown = useCallback(
    (e: KeyboardEvent): void => {
      consumedPointerRef.current = null
      if (e.defaultPrevented || e.repeat || e.nativeEvent.isComposing || e.keyCode === 229 || !OPEN_KEYS.has(e.key))
        return
      // Enter/Space belong to the focused source host. Bubbled activation
      // from an input, button or editable descendant retains native behavior;
      // the explicit context-menu key may still open its enclosing menu.
      if (e.key !== "ContextMenu" && e.target !== e.currentTarget) return
      e.preventDefault()
      onOpen()
    },
    [onOpen],
  )

  return {
    armed,
    handlers: { onClickCapture, onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onContextMenu, onKeyDown },
  }
}
