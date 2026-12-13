"use client"

import type { ComponentPropsWithRef, ReactNode, SyntheticEvent } from "react"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { Icon } from "../../icon"
import type { ControlProps } from "../../liquid-component-props"
import { requireText } from "../../shared/consumer-text"
import type { ExclusiveState } from "../../shared/exclusive-state"
import { useForwardedRef } from "../../shared/merge-refs"
import { useControllableState } from "../../shared/use-controllable-state"
import { Button } from "../button/button"

/** Commands operate on destination values; routing and persistence belong to the caller. */
export interface NavigationStackController<T> {
  readonly push: (destination: T) => void
  readonly back: () => void
  readonly replace: (destination: T) => void
  readonly popToRoot: () => void
  readonly depth: number
  readonly path: readonly T[]
}

/** A value-driven navigation path with a persistent root screen. */
interface NavigationStackBaseProps<T>
  extends ControlProps<HTMLDivElement>,
    Omit<ComponentPropsWithRef<"div">, "children" | "className" | "style" | "ref" | "onChange" | "defaultValue"> {
  /** Root content, or a render function receiving navigation commands. */
  readonly children: ReactNode | ((navigation: NavigationStackController<T>) => ReactNode)
  /** Controlled destination path, excluding the root. @defaultValue undefined */
  readonly value?: readonly T[]
  /** Initial uncontrolled destination path. @defaultValue [] */
  readonly defaultValue?: readonly T[]
  /** Animate the initial screen when the stack mounts. Later pushes follow the system motion preference. @defaultValue true */
  readonly animateOnMount?: boolean
  /** Receives requested destination paths in either state mode. @defaultValue undefined */
  readonly onChange?: (path: readonly T[]) => void
  /** Stable identity for each destination value; duplicates at different depths are supported. */
  readonly getDestinationKey: (destination: T) => string | number
  /** Renders each destination without owning application routing. */
  readonly renderDestination: (destination: T, navigation: NavigationStackController<T>) => ReactNode
  /** Complete consumer-owned name and text for the built-in back button. */
  readonly backLabel?: string
  /** Additional header content. @defaultValue undefined */
  readonly header?: ReactNode | ((navigation: NavigationStackController<T>) => ReactNode)
  /** Custom back control render slot; null hides the built-in button. @defaultValue undefined */
  readonly backButton?: ReactNode | ((navigation: NavigationStackController<T>) => ReactNode)
}

/** Controlled path and uncontrolled seed are mutually exclusive. */
interface NavigationStackDefaultBackProps<T> extends NavigationStackBaseProps<T> {
  readonly backButton?: undefined
  readonly backLabel: string
}
interface NavigationStackCustomBackProps<T> extends NavigationStackBaseProps<T> {
  readonly backButton: Exclude<ReactNode, undefined> | ((navigation: NavigationStackController<T>) => ReactNode)
}
type NavigationStackBackProps<T> = NavigationStackDefaultBackProps<T> | NavigationStackCustomBackProps<T>
export type NavigationStackProps<T> = ExclusiveState<NavigationStackBackProps<T>, "value", "defaultValue">

/** A React translation of SwiftUI NavigationStack's root, path, and destination builder. */
export function NavigationStack<T>({
  children,
  value,
  defaultValue = [],
  animateOnMount = true,
  onChange,
  getDestinationKey,
  renderDestination,
  backLabel,
  header,
  backButton,
  className = "",
  ref,
  onPointerDownCapture,
  onClickCapture,
  onKeyDownCapture,
  ...props
}: NavigationStackProps<T>) {
  if (backButton === undefined) requireText(backLabel, "NavigationStack.backLabel")
  const [path, setPath] = useControllableState<readonly T[]>({
    value,
    defaultValue,
    onChange,
    componentName: "NavigationStack",
    propName: "value",
    shouldNotify: (next, previous) =>
      next.length !== previous.length || next.some((item, index) => !Object.is(item, previous[index])),
  })
  // Every pushed occurrence has its own identity, including duplicate values.
  // Keep only the common active prefix; a pop followed by a push never revives
  // a removed screen's component state, even during its exit transition.
  const [initialDepth] = useState(path.length)
  const [history, setHistory] = useState(() => ({
    path,
    nextId: path.length + 1,
    entries: path.map((destination, index) => ({ destination, key: getDestinationKey(destination), id: index + 1 })),
  }))
  let entries = history.entries
  if (history.path !== path) {
    let shared = 0
    while (
      shared < Math.min(history.path.length, path.length) &&
      getDestinationKey(history.path[shared] as T) === getDestinationKey(path[shared] as T)
    )
      shared++
    let nextId = history.nextId
    entries = path.map((destination, index) => ({
      destination,
      key: getDestinationKey(destination),
      id: index < shared ? (history.entries[index] as (typeof history.entries)[number]).id : nextId++,
    }))
    if (path.length < history.path.length) entries.push(...history.entries.slice(path.length))
    setHistory({ path, entries, nextId })
  }
  const depth = path.length
  const [, setElementRef] = useForwardedRef<HTMLDivElement>(ref)
  const screens = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (history.entries.length <= path.length) return
    const outgoing = screens.current?.querySelector<HTMLElement>(':scope > [data-position="next"]')
    const durations = outgoing ? getComputedStyle(outgoing).transitionDuration.split(",") : []
    const duration = Math.max(
      0,
      ...durations.map((value) => Number.parseFloat(value) * (value.trim().endsWith("ms") ? 1 : 1000)),
    )
    const timer = setTimeout(
      () =>
        setHistory((previous) =>
          previous.path === path ? { ...previous, entries: previous.entries.slice(0, path.length) } : previous,
        ),
      duration,
    )
    return () => clearTimeout(timer)
  }, [path, history.entries.length])
  const previous = useRef({ depth, key: depth ? getDestinationKey(path[depth - 1] as T) : null })
  const returnFocus = useRef<(HTMLElement | null)[]>([])
  const invokingControl = useRef<HTMLElement | null>(null)
  function rememberInvoker(event: SyntheticEvent<HTMLDivElement>) {
    const target = event.target instanceof Element ? event.target : null
    const control = target?.closest<HTMLElement>(
      'button, a[href], input, select, textarea, [role="button"], [tabindex]',
    )
    const screen = control?.closest(".lq-navigation-stack-screen")
    invokingControl.current =
      control && screen?.getAttribute("data-position") === "current" && screen.parentElement === screens.current
        ? control
        : null
  }
  const currentKey = depth ? getDestinationKey(path[depth - 1] as T) : null
  useLayoutEffect(() => {
    const screen = screens.current?.querySelector<HTMLElement>(':scope > [data-position="current"]')
    if (depth < previous.current.depth) {
      const target = returnFocus.current[depth]
      if (target?.isConnected && !target.closest("[inert]")) target.focus()
      else screen?.focus()
    } else if (depth > previous.current.depth || currentKey !== previous.current.key) {
      const heading = Array.from(
        screen?.querySelectorAll<HTMLElement>(
          "h1[tabindex], h2[tabindex], h3[tabindex], h4[tabindex], h5[tabindex], h6[tabindex]",
        ) ?? [],
      ).find(
        (candidate) =>
          candidate.closest(".lq-navigation-stack-screen") === screen && !candidate.closest("[inert], [hidden]"),
      )
      ;(heading ?? screen)?.focus()
    }
    previous.current = { depth, key: currentKey }
  }, [depth, currentKey])
  const navigation: NavigationStackController<T> = {
    depth,
    path,
    back: () => setPath((previous) => (previous.length ? previous.slice(0, -1) : previous)),
    popToRoot: () => setPath((previous) => (previous.length ? [] : previous)),
    replace: (destination) => setPath((previous) => [...previous.slice(0, -1), destination]),
    push: (destination) => {
      const invoker =
        invokingControl.current ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null)
      invokingControl.current = null
      setPath((previous) => {
        returnFocus.current[previous.length] = invoker
        return [...previous, destination]
      })
    },
  }
  return (
    <div
      {...props}
      ref={setElementRef}
      className={`lq-navigation-stack ${className}`}
      onPointerDownCapture={(event) => {
        rememberInvoker(event)
        onPointerDownCapture?.(event)
      }}
      onClickCapture={(event) => {
        rememberInvoker(event)
        onClickCapture?.(event)
      }}
      onKeyDownCapture={(event) => {
        invokingControl.current = null
        onKeyDownCapture?.(event)
      }}
    >
      <div className="lq-navigation-stack-header">
        {depth > 0 &&
          (backButton === undefined ? (
            <Button
              className="lq-navigation-stack-back"
              aria-label={requireText(backLabel, "NavigationStack.backLabel")}
              variant="glass"
              leadingIcon={<Icon name="chevron-left" />}
              onClick={navigation.back}
            >
              {backLabel}
            </Button>
          ) : typeof backButton === "function" ? (
            backButton(navigation)
          ) : (
            backButton
          ))}
        {typeof header === "function" ? header(navigation) : header}
      </div>
      <div ref={screens} className="lq-navigation-stack-screens">
        <div
          className="lq-navigation-stack-screen"
          tabIndex={-1}
          data-position={depth === 0 ? "current" : "previous"}
          data-skip-entry={!animateOnMount || undefined}
          inert={depth !== 0}
          aria-hidden={depth !== 0}
        >
          {typeof children === "function" ? children(navigation) : children}
        </div>
        {entries.map(({ destination, id }, index) => (
          <div
            key={id}
            className="lq-navigation-stack-screen"
            tabIndex={-1}
            data-position={index + 1 === depth ? "current" : index + 1 < depth ? "previous" : "next"}
            data-skip-entry={(!animateOnMount && id <= initialDepth) || undefined}
            inert={index + 1 !== depth}
            aria-hidden={index + 1 !== depth}
          >
            {renderDestination(destination, navigation)}
          </div>
        ))}
      </div>
    </div>
  )
}
