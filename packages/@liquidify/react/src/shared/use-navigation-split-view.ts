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
import type { ExclusiveState } from "./exclusive-state"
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
  readonly previous: T
  readonly current: T
  readonly reason: AdaptiveLayoutReason
}
export interface AdaptiveBarOptionsBase {
  /** Controlled bar presentation. @defaultValue undefined */
  readonly state?: AdaptiveBarState
  /** Initial uncontrolled bar presentation. @defaultValue "expanded" */
  readonly defaultState?: AdaptiveBarState
  /** Receives requested bar state and its reason. @defaultValue undefined */
  readonly onStateChange?: (next: AdaptiveBarState, details: AdaptiveStateChange<AdaptiveBarState>) => void
  /** Automatic bar response to scrolling. @defaultValue "pinned" */
  readonly scrollBehavior?: AdaptiveScrollBehavior
  /** Pause automatic scroll transitions. @defaultValue false */
  readonly suspended?: boolean
  /** Allow bar minimization in wide layouts. @defaultValue false */
  readonly wide?: boolean
  /** Changing this key resets automatic presentation. @defaultValue undefined */
  readonly resetKey?: string | number
}
export type AdaptiveBarOptions = ExclusiveState<AdaptiveBarOptionsBase, "state", "defaultState">

export type AdaptivePresentationChange =
  | (AdaptiveStateChange<AdaptiveBarState> & { target: AdaptiveBarPlacement })
  | (AdaptiveStateChange<boolean> & { target: "sidebar" })
export interface AdaptiveLayoutControllerOptions {
  readonly rootRef: RefObject<HTMLElement | null>
  readonly scrollRef: RefObject<HTMLElement | null>
  /** Automatic bar response to scrolling. @defaultValue "pinned" */
  readonly scrollBehavior?: AdaptiveScrollBehavior
  /** Top-bar state and scroll policy. @defaultValue undefined */
  readonly topBar?: AdaptiveBarOptions
  /** Bottom-bar state and scroll policy. @defaultValue undefined */
  readonly bottomBar?: AdaptiveBarOptions
  /** Controlled sidebar presentation. @defaultValue undefined */
  readonly sidebarOpen?: boolean
  /** Initial uncontrolled sidebar visibility. @defaultValue true */
  readonly defaultSidebarOpen?: boolean
  /** Receives requested sidebar visibility and reason. @defaultValue undefined */
  readonly onSidebarOpenChange?: (open: boolean, details: AdaptiveStateChange<boolean>) => void
  /** Observes committed bar/sidebar presentation changes. @defaultValue undefined */
  readonly onPresentationChange?: (change: AdaptivePresentationChange) => void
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
    componentName: "NavigationSplitView",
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
export function useAdaptiveLayoutController(options: AdaptiveLayoutControllerOptions) {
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
    // Native fragment/history restoration may scroll before hydration attaches
    // our handler. The first user gesture must start from that existing offset.
    last.current = Math.max(0, Math.min(scroll.scrollTop, Math.max(0, scroll.scrollHeight - scroll.clientHeight)))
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
    /** Current presentation of the top bar. */
    topBarState: top.state,
    /** Current presentation of the bottom bar. */
    bottomBarState: bottom.state,
    /** Whether the sidebar is shown in the expanded layout. */
    sidebarOpen: sidebar.state,
    /** Whether the observed layout root currently uses compact geometry. */
    compactLayout,
    /** Requests a presentation for the top or bottom bar and accepts a change reason. */
    requestBarState,
    /** Requests a change to sidebar visibility and accepts a change reason. */
    setSidebarOpen,
    /** Restores the top bar, bottom bar or both bars to expanded presentation. */
    expand,
    /** Pauses automatic bar transitions for the chosen target. Call the returned cleanup when the interaction ends. */
    registerInteraction,
    /** Registers a region element so the bar can check its availability before minimizing. Call the returned cleanup when the region is removed. */
    registerRegion,
    /** Connects the layout root, including its ref and keyboard handling. */
    getRootProps,
    /** Connects the element that owns scrolling to the layout’s scroll handler. */
    getScrollProps,
    /** Connects the bar element for the chosen placement, including its visibility and interaction handlers. */
    getBarProps,
    /** Connects the sidebar element, including its ref and focus handlers. */
    getSidebarProps,
  }
}

export type AdaptiveLayoutController = ReturnType<typeof useAdaptiveLayoutController>

/** The requested expanded-column visibility; automatic resolves to all available columns. */
export type NavigationSplitViewVisibility = "automatic" | "all" | "doubleColumn" | "detailOnly"
/** A semantic column, independent of the current viewport size. */
export type NavigationSplitViewColumn = "sidebar" | "content" | "detail"
/** Headless split-view configuration. Secondary state axes each have an independent triad. */
export interface UseNavigationSplitViewOptionsBase
  extends Omit<AdaptiveLayoutControllerOptions, "sidebarOpen" | "defaultSidebarOpen" | "onSidebarOpenChange"> {
  /** Controlled expanded-column visibility. @defaultValue undefined */
  readonly value?: NavigationSplitViewVisibility
  /** Initial expanded-column visibility. @defaultValue "automatic" */
  readonly defaultValue?: NavigationSplitViewVisibility
  /** Receives requested expanded-column visibility. @defaultValue undefined */
  readonly onChange?: (visibility: NavigationSplitViewVisibility) => void
  /** Number of available navigation columns. @defaultValue 2 */
  readonly columns?: 2 | 3
  /** Controlled compact-column preference. @defaultValue undefined */
  readonly preferredCompactColumn?: NavigationSplitViewColumn
  /** Initial compact-column preference. @defaultValue "sidebar" */
  readonly defaultPreferredCompactColumn?: NavigationSplitViewColumn
  /** Receives requested compact columns. @defaultValue undefined */
  readonly onPreferredCompactColumnChange?: (column: NavigationSplitViewColumn) => void
  /**
   * Sets the compact sidebar visibility in controlled mode. Omit it to manage visibility internally from defaultCompactOpen.
   * @defaultValue undefined
   */
  readonly compactOpen?: boolean
  /** Initial compact modal visibility. @defaultValue false */
  readonly defaultCompactOpen?: boolean
  /** Receives requested compact modal visibility. @defaultValue undefined */
  readonly onCompactOpenChange?: (open: boolean) => void
}
/** Independent controlled values exclude only their corresponding defaults. */
export type UseNavigationSplitViewOptions = ExclusiveState<UseNavigationSplitViewOptionsBase, "value", "defaultValue"> &
  ExclusiveState<UseNavigationSplitViewOptionsBase, "preferredCompactColumn", "defaultPreferredCompactColumn"> &
  ExclusiveState<UseNavigationSplitViewOptionsBase, "compactOpen", "defaultCompactOpen">

/** Owns responsive column state while reusing the shared bar/scroll interaction engine. */
export function useNavigationSplitView({
  value,
  defaultValue = "automatic",
  onChange,
  columns = 2,
  preferredCompactColumn,
  defaultPreferredCompactColumn = "sidebar",
  onPreferredCompactColumnChange,
  compactOpen,
  defaultCompactOpen = false,
  onCompactOpenChange,
  ...options
}: UseNavigationSplitViewOptions) {
  const [columnVisibility, setVisibility] = useControllableState<NavigationSplitViewVisibility>({
    value,
    defaultValue,
    onChange,
    componentName: "NavigationSplitView",
    propName: "value",
  })
  const [preferredColumn, setPreferredCompactColumn] = useControllableState<NavigationSplitViewColumn>({
    value: preferredCompactColumn,
    defaultValue: defaultPreferredCompactColumn,
    onChange: onPreferredCompactColumnChange,
    componentName: "NavigationSplitView",
    propName: "preferredCompactColumn",
  })
  const [isCompactOpen, setCompactOpen] = useControllableState<boolean>({
    value: compactOpen,
    defaultValue: defaultCompactOpen,
    onChange: onCompactOpenChange,
    componentName: "NavigationSplitView",
    propName: "compactOpen",
  })
  const pendingVisibility = useRef<{ value: NavigationSplitViewVisibility; reason: AdaptiveLayoutReason } | null>(null)
  const requestVisibility = useCallback(
    (next: NavigationSplitViewVisibility, reason: AdaptiveLayoutReason) => {
      pendingVisibility.current = value === undefined && next !== columnVisibility ? { value: next, reason } : null
      setVisibility(next)
    },
    [value, columnVisibility, setVisibility],
  )
  const setColumnVisibility = useCallback(
    (next: NavigationSplitViewVisibility) => requestVisibility(next, "programmatic"),
    [requestVisibility],
  )
  const resolvedVisibility = columnVisibility === "automatic" ? "all" : columnVisibility
  const sidebarOpen = resolvedVisibility === "all" || (columns === 2 && resolvedVisibility === "doubleColumn")
  const engine = useAdaptiveLayoutController({
    ...options,
    sidebarOpen,
    onPresentationChange: (change) => {
      if (change.target !== "sidebar") {
        options.onPresentationChange?.(change)
        return
      }
      const request = pendingVisibility.current
      pendingVisibility.current = null
      options.onPresentationChange?.({
        ...change,
        reason: value === undefined && request?.value === columnVisibility ? request.reason : "controlled",
      })
    },
  })
  // A committed visibility value may leave the sidebar boolean unchanged.
  // Consume that request now so a later column-count change cannot inherit it.
  useLayoutEffect(() => {
    if (pendingVisibility.current?.value === columnVisibility) pendingVisibility.current = null
  }, [columnVisibility])
  return {
    ...engine,
    /** The requested column visibility when using a split-view controller. */
    columnVisibility,
    /** Requests expanded column visibility for a split view. */
    setColumnVisibility,
    /** Requests a change to sidebar visibility and accepts a change reason. */
    setSidebarOpen: (open: boolean, reason: AdaptiveLayoutReason = "programmatic") =>
      requestVisibility(open ? "all" : columns === 3 ? "doubleColumn" : "detailOnly", reason),
    /** The column requested for compact split-view navigation. */
    preferredCompactColumn: preferredColumn,
    /** The compact column available for the current two- or three-column configuration. */
    compactColumn: preferredColumn === "content" && columns === 2 ? ("detail" as const) : preferredColumn,
    /** Requests a different compact column in a split view. */
    setPreferredCompactColumn,
    /** Whether the split view’s compact sidebar is open. */
    compactOpen: isCompactOpen,
    /** Requests an open or closed compact sidebar in a split view. */
    setCompactOpen,
  }
}
export type NavigationSplitViewController = ReturnType<typeof useNavigationSplitView>

/** Restore focus to the control that opened a compact column, or to its heading. */
export function useNavigationSplitFocus(
  root: RefObject<HTMLElement | null>,
  compactStack: boolean,
  compactColumn: NavigationSplitViewColumn,
) {
  const previousColumn = useRef<NavigationSplitViewColumn>(compactColumn)
  const columnInvokers = useRef<Partial<Record<NavigationSplitViewColumn, HTMLElement>>>({})
  useLayoutEffect(() => {
    if (compactStack && previousColumn.current !== compactColumn) {
      const target = columnInvokers.current[compactColumn]
      const selector =
        compactColumn === "sidebar"
          ? ".lq-adaptive-primary"
          : compactColumn === "content"
            ? ".lq-navigation-split-content"
            : ".lq-adaptive-content"
      const column = root.current?.querySelector<HTMLElement>(selector)
      if (target?.isConnected && column?.contains(target) && !target.closest("[inert]")) target.focus()
      else {
        const heading = column?.querySelector<HTMLElement>("h1[tabindex], h2[tabindex], h3[tabindex]")
        ;(heading ?? column)?.focus()
      }
    }
    previousColumn.current = compactColumn
  }, [compactStack, compactColumn, root])

  return (target: EventTarget | null) => {
    if (!compactStack || !(target instanceof Element)) return
    const control = target.closest<HTMLElement>("button, a[href], input, [tabindex]")
    if (control && !control.closest(".lq-navigation-split-back")) columnInvokers.current[compactColumn] = control
  }
}
