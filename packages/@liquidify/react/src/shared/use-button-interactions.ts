"use client"

import type { KeyboardEvent, MouseEvent, PointerEvent } from "react"
import { useCallback, useLayoutEffect, useRef } from "react"

type Gesture = { kind: "pointer"; id: number; cancelled: boolean } | { kind: "key"; key: string; cancelled: boolean }

type Observations = {
  unavailable: boolean
  onPress?: (pressed: boolean) => void
  onHover?: (hovered: boolean) => void
}

/** Button-only observation: never captures pointers, synthesizes clicks or changes native defaults. */
export function useButtonInteractions(observations: Observations) {
  const latest = useRef(observations)
  const state = useRef({
    pressed: false,
    hovered: false,
    gesture: null as Gesture | null,
    cancelledClick: false,
    releaseTimer: undefined as ReturnType<typeof setTimeout> | undefined,
    updateListeners: undefined as (() => void) | undefined,
    detach: undefined as (() => void) | undefined,
  })

  const press = useCallback((value: boolean) => {
    if (state.current.pressed === value) return
    state.current.pressed = value
    state.current.updateListeners?.()
    latest.current.onPress?.(value)
  }, [])
  const hover = useCallback((value: boolean) => {
    if (state.current.hovered === value) return
    state.current.hovered = value
    state.current.updateListeners?.()
    latest.current.onHover?.(value)
  }, [])
  const cancel = useCallback(
    (suppressClick = true) => {
      const gesture = state.current.gesture
      if (gesture) {
        gesture.cancelled = true
        if (suppressClick) state.current.cancelledClick = true
      }
      press(false)
    },
    [press],
  )
  const release = useCallback(() => {
    state.current.gesture = null
    state.current.updateListeners?.()
    // A native click follows the release in the same input task. Do not retain
    // cancellation into unrelated later keyboard/assistive/programmatic clicks.
    clearTimeout(state.current.releaseTimer)
    state.current.releaseTimer = setTimeout(() => {
      state.current.cancelledClick = false
      state.current.releaseTimer = undefined
    }, 0)
    press(false)
  }, [press])

  useLayoutEffect(() => {
    latest.current = observations
    if (observations.unavailable) {
      cancel()
      hover(false)
    }
  }, [observations, cancel, hover])

  const ref = useCallback(
    (node: HTMLElement | null) => {
      state.current.detach?.()
      if (!node) return
      const document = node.ownerDocument
      const window = document.defaultView
      const move = (event: globalThis.PointerEvent) => {
        const gesture = state.current.gesture
        if (gesture?.kind !== "pointer" || gesture.id !== event.pointerId || gesture.cancelled) return
        const bounds = node.getBoundingClientRect()
        press(
          event.clientX >= bounds.left &&
            event.clientX < bounds.right &&
            event.clientY >= bounds.top &&
            event.clientY < bounds.bottom,
        )
      }
      const pointerUp = (event: globalThis.PointerEvent) => {
        const gesture = state.current.gesture
        if (gesture?.kind === "pointer" && gesture.id === event.pointerId) release()
      }
      const pointerCancel = (event: globalThis.PointerEvent) => {
        const gesture = state.current.gesture
        if (gesture?.kind !== "pointer" || gesture.id !== event.pointerId) return
        cancel()
        release()
      }
      const keyUp = (event: globalThis.KeyboardEvent) => {
        const gesture = state.current.gesture
        if (gesture?.kind === "key" && gesture.key === event.key) release()
      }
      const blur = () => {
        cancel()
        hover(false)
      }
      const visibility = () => {
        if (document.hidden) blur()
      }
      let listening = false
      const updateListeners = () => {
        const needed = state.current.gesture !== null || state.current.hovered
        if (listening === needed) return
        listening = needed
        if (needed) {
          document.addEventListener("pointermove", move, true)
          document.addEventListener("pointerup", pointerUp, true)
          document.addEventListener("pointercancel", pointerCancel, true)
          document.addEventListener("keyup", keyUp, true)
          document.addEventListener("visibilitychange", visibility)
          window?.addEventListener("blur", blur)
        } else {
          document.removeEventListener("pointermove", move, true)
          document.removeEventListener("pointerup", pointerUp, true)
          document.removeEventListener("pointercancel", pointerCancel, true)
          document.removeEventListener("keyup", keyUp, true)
          document.removeEventListener("visibilitychange", visibility)
          window?.removeEventListener("blur", blur)
        }
      }
      state.current.updateListeners = updateListeners
      let attached = true
      const detach = () => {
        if (!attached) return
        attached = false
        if (listening) {
          document.removeEventListener("pointermove", move, true)
          document.removeEventListener("pointerup", pointerUp, true)
          document.removeEventListener("pointercancel", pointerCancel, true)
          document.removeEventListener("keyup", keyUp, true)
          document.removeEventListener("visibilitychange", visibility)
          window?.removeEventListener("blur", blur)
        }
        state.current.gesture = null
        state.current.updateListeners = undefined
        state.current.cancelledClick = false
        clearTimeout(state.current.releaseTimer)
        press(false)
        hover(false)
        state.current.detach = undefined
      }
      state.current.detach = detach
      return detach
    },
    [cancel, hover, press, release],
  )

  const begin = (gesture: Gesture) => {
    if (latest.current.unavailable || (state.current.gesture && !state.current.gesture.cancelled)) return
    clearTimeout(state.current.releaseTimer)
    state.current.cancelledClick = false
    state.current.gesture = gesture
    press(true)
  }

  return {
    ref,
    pointerDown(event: PointerEvent<HTMLElement>) {
      if (event.defaultPrevented || event.button !== 0 || event.isPrimary === false) return
      begin({ kind: "pointer", id: event.pointerId, cancelled: false })
    },
    pointerEnter(event: PointerEvent<HTMLElement>) {
      if (!event.defaultPrevented && !latest.current.unavailable && event.pointerType !== "touch") hover(true)
      const gesture = state.current.gesture
      if (gesture?.kind === "pointer" && gesture.id === event.pointerId && !gesture.cancelled) press(true)
    },
    pointerLeave(event: PointerEvent<HTMLElement>) {
      if (event.pointerType !== "touch") hover(false)
      const gesture = state.current.gesture
      if (gesture?.kind === "pointer" && gesture.id === event.pointerId) press(false)
    },
    keyDown(event: KeyboardEvent<HTMLElement>) {
      if (event.defaultPrevented || event.repeat || event.target !== event.currentTarget) return
      const node = event.currentTarget
      const button = node.matches(
        'button, input[type="button"], input[type="submit"], input[type="reset"], [role="button"]',
      )
      const link = node.matches('a[href], [role="link"]')
      if ((event.key === "Enter" && (button || link)) || (event.key === " " && button)) {
        begin({ kind: "key", key: event.key, cancelled: false })
      }
    },
    blur() {
      // WebKit may move focus away from a button during pointer-down. End the
      // observation while retaining the browser's native click activation.
      cancel(state.current.gesture?.kind !== "pointer")
    },
    lostPointerCapture(event: PointerEvent<HTMLElement>) {
      const gesture = state.current.gesture
      if (gesture?.kind === "pointer" && gesture.id === event.pointerId) cancel()
    },
    cancelClick(event: MouseEvent<HTMLElement>) {
      // HTMLElement.click() and assistive click-only activation have no held
      // phase. A cancelled physical gesture must not swallow script clicks.
      return state.current.cancelledClick && (event.isTrusted || event.detail > 0)
    },
  }
}

/** Native wrappers compose Button visuals without adopting its observation API. */
export function withoutButtonObservations<T extends object>(
  props: T,
): Omit<T, keyof Omit<Observations, "unavailable">> {
  const attributes = { ...props }
  Reflect.deleteProperty(attributes, "onPress")
  Reflect.deleteProperty(attributes, "onHover")
  return attributes
}
