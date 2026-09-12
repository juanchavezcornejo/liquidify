"use client"

import {
  type HTMLAttributes,
  type Ref,
  type RefObject,
  type UIEvent,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from "react"
import { mergeRefs } from "./merge-refs"
import { useControllableState } from "./use-controllable-state"

export type AdaptiveBarPlacement = "top" | "bottom"
export type AdaptiveInteractionTarget = AdaptiveBarPlacement | "both"
export type AdaptiveBarState = "expanded" | "minimized" | "hidden"
export type AdaptiveScrollBehavior = "pinned" | "minimize" | "hide"
export type AdaptiveLayoutReason =
  | "scroll"
  | "expand"
  | "focus"
  | "navigation"
  | "configuration"
  | "resize"
  | "programmatic"
  | "toggle"
  | "controlled"
export interface AdaptiveStateChange<T> {
  previous: T
  current: T
  reason: AdaptiveLayoutReason
}
export interface AdaptiveBarOptions {
  state?: AdaptiveBarState
  defaultState?: AdaptiveBarState
  onStateChange?: (next: AdaptiveBarState, details: AdaptiveStateChange<AdaptiveBarState>) => void
  scrollBehavior?: AdaptiveScrollBehavior
  suspended?: boolean
  wide?: boolean
  resetKey?: string | number
}
export type AdaptivePresentationChange =
  | (AdaptiveStateChange<AdaptiveBarState> & { target: AdaptiveBarPlacement })
  | (AdaptiveStateChange<boolean> & { target: "sidebar" })
export interface UseAdaptiveAppLayoutOptions {
  rootRef: RefObject<HTMLElement | null>
  scrollRef: RefObject<HTMLElement | null>
  scrollBehavior?: AdaptiveScrollBehavior
  topBar?: AdaptiveBarOptions
  bottomBar?: AdaptiveBarOptions
  sidebarOpen?: boolean
  defaultSidebarOpen?: boolean
  onSidebarOpenChange?: (open: boolean, details: AdaptiveStateChange<boolean>) => void
  onPresentationChange?: (change: AdaptivePresentationChange) => void
}
type ElementProps = HTMLAttributes<HTMLElement> & { ref?: Ref<HTMLElement> }
type TargetRecord<T> = Record<AdaptiveBarPlacement, T>
const placements: readonly AdaptiveBarPlacement[] = ["top", "bottom"]
const targets = (target: AdaptiveInteractionTarget) => (target === "both" ? placements : [target])

function usePresentationState<T>(
  value: T | undefined,
  defaultValue: T,
  onChange: ((next: T, details: AdaptiveStateChange<T>) => void) | undefined,
  propName: string,
) {
  const reason = useRef<AdaptiveLayoutReason>("programmatic")
  const previous = useRef(value ?? defaultValue)
  const [state, setState] = useControllableState({
    value,
    defaultValue,
    componentName: "AdaptiveAppLayout",
    propName,
    onChange: (next) => onChange?.(next, { previous: previous.current, current: next, reason: reason.current }),
  })
  const stateRef = useRef(state)
  stateRef.current = state
  const request = useCallback(
    (next: T, why: AdaptiveLayoutReason = "programmatic") => {
      reason.current = why
      previous.current = stateRef.current
      setState(next)
      if (value === undefined) stateRef.current = next
    },
    [setState, value],
  )
  const getState = useCallback(() => stateRef.current, [])
  return { state, request, getState }
}

/** Element-scroll controller. Geometry, material, and application actions are separate concerns. */
export function useAdaptiveAppLayout(options: UseAdaptiveAppLayoutOptions) {
  const top = usePresentationState(
    options.topBar?.state,
    options.topBar?.defaultState ?? "expanded",
    options.topBar?.onStateChange,
    "topBar.state",
  )
  const bottom = usePresentationState(
    options.bottomBar?.state,
    options.bottomBar?.defaultState ?? "expanded",
    options.bottomBar?.onStateChange,
    "bottomBar.state",
  )
  const sidebar = usePresentationState(
    options.sidebarOpen,
    options.defaultSidebarOpen ?? true,
    options.onSidebarOpenChange,
    "sidebarOpen",
  )
  const mounted = useRef(false)
  useLayoutEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const [compactLayout, setCompactLayout] = useState(false)
  const compact = useRef(false)
  const bars = useRef<TargetRecord<HTMLElement | null>>({ top: null, bottom: null })
  const sidebarElement = useRef<HTMLElement | null>(null)
  const focusWithin = useRef({ top: false, bottom: false, sidebar: false })
  const regions = useRef<TargetRecord<Set<HTMLElement>>>({ top: new Set(), bottom: new Set() })
  const interactions = useRef<TargetRecord<Set<symbol>>>({ top: new Set(), bottom: new Set() })
  const pointers = useRef<TargetRecord<Set<number>>>({ top: new Set(), bottom: new Set() })
  const composing = useRef<TargetRecord<boolean>>({ top: false, bottom: false })
  const travel = useRef<TargetRecord<number>>({ top: 0, bottom: 0 })
  const last = useRef(0)
  const latest = useRef({ options, top, bottom, sidebar })
  latest.current = { options, top, bottom, sidebar }
  const pending = useRef<
    Partial<
      Record<AdaptiveBarPlacement | "sidebar", { value: AdaptiveBarState | boolean; reason: AdaptiveLayoutReason }>
    >
  >({})

  const requestBarState = useCallback(
    (target: AdaptiveBarPlacement, next: AdaptiveBarState, reason: AdaptiveLayoutReason = "programmatic") => {
      travel.current[target] = 0
      const channel = latest.current[target]
      if (channel.getState() === next) return
      pending.current[target] = { value: next, reason }
      channel.request(next, reason)
    },
    [],
  )
  const setSidebarOpen = useCallback((open: boolean, reason: AdaptiveLayoutReason = "programmatic") => {
    if (latest.current.sidebar.getState() === open) return
    pending.current.sidebar = { value: open, reason }
    latest.current.sidebar.request(open, reason)
  }, [])
  const expand = useCallback(
    (target: AdaptiveInteractionTarget = "both") => {
      for (const placement of targets(target)) requestBarState(placement, "expanded", "expand")
    },
    [requestBarState],
  )

  const committed = useRef({ top: top.state, bottom: bottom.state, sidebar: sidebar.state })
  useLayoutEffect(() => {
    for (const target of [...placements, "sidebar"] as const) {
      const current = target === "sidebar" ? sidebar.state : target === "top" ? top.state : bottom.state
      const previous = committed.current[target]
      if (previous === current) continue
      const request = pending.current[target]
      const isControlled =
        target === "sidebar"
          ? options.sidebarOpen !== undefined
          : target === "top"
            ? options.topBar?.state !== undefined
            : options.bottomBar?.state !== undefined
      const reason = !isControlled && request?.value === current ? request.reason : "controlled"
      delete pending.current[target]
      // An explicit controlled hide may remove the active element. Hand focus
      // to the owned scroll surface rather than leaving it in inert content.
      const element = target === "sidebar" ? sidebarElement.current : bars.current[target]
      if (
        (current === "hidden" || current === false) &&
        (element?.contains(document.activeElement) ||
          (focusWithin.current[target] && document.activeElement === document.body))
      ) {
        focusWithin.current[target] = false
        options.scrollRef.current?.focus({ preventScroll: true })
      }
      if (target === "sidebar") {
        committed.current.sidebar = current as boolean
        options.onPresentationChange?.({ target, previous: previous as boolean, current: current as boolean, reason })
      } else {
        committed.current[target] = current as AdaptiveBarState
        options.onPresentationChange?.({
          target,
          previous: previous as AdaptiveBarState,
          current: current as AdaptiveBarState,
          reason,
        })
      }
    }
  }, [
    top.state,
    bottom.state,
    sidebar.state,
    options.scrollRef,
    options.onPresentationChange,
    options.sidebarOpen,
    options.topBar?.state,
    options.bottomBar?.state,
  ])

  const reset = useCallback(
    (target: AdaptiveInteractionTarget, reason: AdaptiveLayoutReason) => {
      last.current = Math.max(0, latest.current.options.scrollRef.current?.scrollTop ?? 0)
      for (const placement of targets(target)) requestBarState(placement, "expanded", reason)
    },
    [requestBarState],
  )
  const registerInteraction = useCallback(
    (target: AdaptiveInteractionTarget) => {
      const token = Symbol()
      for (const placement of targets(target)) interactions.current[placement].add(token)
      reset(target, "configuration")
      return () => {
        for (const placement of targets(target)) {
          interactions.current[placement].delete(token)
          travel.current[placement] = 0
        }
      }
    },
    [reset],
  )
  const registerRegion = useCallback(
    (target: AdaptiveBarPlacement, element: HTMLElement) => {
      regions.current[target].add(element)
      return () => {
        regions.current[target].delete(element)
        queueMicrotask(() => {
          if (mounted.current && !regions.current[target].size) requestBarState(target, "expanded", "configuration")
        })
      }
    },
    [requestBarState],
  )

  const configuration = useRef({ top: options.topBar, bottom: options.bottomBar, behavior: options.scrollBehavior })
  useLayoutEffect(() => {
    const old = configuration.current
    for (const target of placements) {
      const next = options[target === "top" ? "topBar" : "bottomBar"]
      const prev = old[target]
      if (prev?.resetKey !== next?.resetKey) reset(target, "navigation")
      else if (
        old.behavior !== options.scrollBehavior ||
        prev?.scrollBehavior !== next?.scrollBehavior ||
        prev?.wide !== next?.wide ||
        prev?.suspended !== next?.suspended
      )
        reset(target, "configuration")
    }
    configuration.current = { top: options.topBar, bottom: options.bottomBar, behavior: options.scrollBehavior }
  })

  useLayoutEffect(() => {
    const root = options.rootRef.current
    const scroll = options.scrollRef.current
    if (!root || !scroll) return
    let measured = false
    let wasScrollable = false
    const measure = () => {
      const fontSize = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
      const next = root.getBoundingClientRect().width < 48 * fontSize
      if (compact.current !== next) {
        const focused = document.activeElement
        compact.current = next
        setCompactLayout(next)
        if (measured) reset("both", "resize")
        if (focused instanceof HTMLElement && root.contains(focused) && !focused.getClientRects().length)
          scroll.focus({ preventScroll: true })
      }
      const scrollable = scroll.scrollHeight - scroll.clientHeight > 32
      if (measured && wasScrollable && !scrollable) reset("both", "resize")
      wasScrollable = scrollable
      measured = true
    }
    const observer = new ResizeObserver(measure)
    observer.observe(root)
    observer.observe(scroll)
    let content: Element | null = null
    const observeContent = () => {
      if (content) observer.unobserve(content)
      content = scroll.firstElementChild
      if (content) observer.observe(content)
      measure()
    }
    observeContent()
    const mutation = new MutationObserver(observeContent)
    mutation.observe(scroll, { childList: true })
    const release = (event: PointerEvent) => {
      for (const target of placements) pointers.current[target].delete(event.pointerId)
    }
    const cancel = () => {
      for (const target of placements) {
        pointers.current[target].clear()
        composing.current[target] = false
        travel.current[target] = 0
      }
    }
    document.addEventListener("pointerup", release, true)
    document.addEventListener("pointercancel", release, true)
    window.addEventListener("blur", cancel)
    return () => {
      observer.disconnect()
      mutation.disconnect()
      document.removeEventListener("pointerup", release, true)
      document.removeEventListener("pointercancel", release, true)
      window.removeEventListener("blur", cancel)
    }
  }, [options.rootRef, options.scrollRef, reset])

  const onScroll = useCallback(
    (event: UIEvent<HTMLElement>) => {
      if (event.target !== event.currentTarget) return
      const element = event.currentTarget
      const max = Math.max(0, element.scrollHeight - element.clientHeight)
      const y = Math.max(0, Math.min(element.scrollTop, max))
      const delta = y - last.current
      last.current = y
      for (const target of placements) {
        const config = latest.current.options[target === "top" ? "topBar" : "bottomBar"]
        const behavior = config?.scrollBehavior ?? latest.current.options.scrollBehavior ?? "pinned"
        if (behavior === "pinned") continue
        const engaged =
          config?.suspended ||
          interactions.current[target].size ||
          pointers.current[target].size ||
          composing.current[target] ||
          bars.current[target]?.contains(document.activeElement) ||
          sidebarElement.current?.contains(document.activeElement)
        if (engaged) {
          travel.current[target] = 0
          continue
        }
        if (y < 32 || (behavior === "hide" && max - y <= 1)) {
          requestBarState(target, "expanded", "scroll")
          continue
        }
        if (behavior === "minimize" && !compact.current && !config?.wide) continue
        if (!delta) continue
        travel.current[target] =
          Math.sign(delta) === Math.sign(travel.current[target]) ? travel.current[target] + delta : delta
        if (travel.current[target] > 48) {
          if (
            behavior === "minimize" &&
            ![...regions.current[target]].some((node) => node.getClientRects().length > 0)
          ) {
            travel.current[target] = 0
            continue
          }
          requestBarState(target, behavior === "hide" ? "hidden" : "minimized", "scroll")
        } else if (travel.current[target] < -16) requestBarState(target, "expanded", "scroll")
      }
    },
    [requestBarState],
  )

  function getRootProps<T extends HTMLElement = HTMLElement>(
    props: HTMLAttributes<T> & { ref?: Ref<T> } = {},
  ): HTMLAttributes<T> & { ref?: Ref<T> } {
    return {
      ...props,
      ref: mergeRefs<T>((node) => {
        options.rootRef.current = node
      }, props.ref),
      onKeyDownCapture: (event) => {
        props.onKeyDownCapture?.(event)
        if (event.key === "Tab" && !event.defaultPrevented) {
          for (const target of placements) {
            if (latest.current[target].state === "hidden") requestBarState(target, "expanded", "focus")
          }
        }
      },
    }
  }
  function getScrollProps(props: ElementProps = {}): ElementProps {
    return {
      ...props,
      ref: mergeRefs(options.scrollRef, props.ref),
      tabIndex: props.tabIndex ?? 0,
      onScroll: (event) => {
        props.onScroll?.(event)
        if (!event.defaultPrevented) onScroll(event)
      },
    }
  }
  function getBarProps(target: AdaptiveBarPlacement, props: ElementProps = {}): ElementProps {
    return {
      ...props,
      ref: mergeRefs((node) => {
        bars.current[target] = node
      }, props.ref),
      inert: latest.current[target].state === "hidden" || props.inert,
      onFocus: (event) => {
        focusWithin.current[target] = true
        props.onFocus?.(event)
        if (
          !event.defaultPrevented &&
          !(latest.current[target].state === "minimized" && (event.target as Element).closest("[data-bar-expand]"))
        )
          requestBarState(target, "expanded", "focus")
      },
      onBlur: (event) => {
        props.onBlur?.(event)
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node))
          focusWithin.current[target] = false
      },
      onPointerDownCapture: (event) => {
        props.onPointerDownCapture?.(event)
        if (!event.defaultPrevented) pointers.current[target].add(event.pointerId)
      },
      onCompositionStartCapture: (event) => {
        props.onCompositionStartCapture?.(event)
        composing.current[target] = true
      },
      onCompositionEndCapture: (event) => {
        props.onCompositionEndCapture?.(event)
        composing.current[target] = false
        travel.current[target] = 0
      },
    }
  }
  function getSidebarProps<T extends HTMLElement = HTMLElement>(
    props: HTMLAttributes<T> & { ref?: Ref<T> } = {},
  ): HTMLAttributes<T> & { ref?: Ref<T> } {
    return {
      ...props,
      inert: !sidebar.state || props.inert,
      ref: mergeRefs<T>((node) => {
        sidebarElement.current = node
      }, props.ref),
      onFocus: (event) => {
        focusWithin.current.sidebar = true
        props.onFocus?.(event)
        if (!event.defaultPrevented) reset("both", "focus")
      },
      onBlur: (event) => {
        props.onBlur?.(event)
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node))
          focusWithin.current.sidebar = false
      },
    }
  }

  return {
    topBarState: top.state,
    bottomBarState: bottom.state,
    sidebarOpen: sidebar.state,
    compactLayout,
    requestBarState,
    setSidebarOpen,
    expand,
    registerInteraction,
    registerRegion,
    getRootProps,
    getScrollProps,
    getBarProps,
    getSidebarProps,
  }
}

export type AdaptiveLayoutController = ReturnType<typeof useAdaptiveAppLayout>
