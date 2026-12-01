"use client"

import { LENS_PRESETS, useGlass, useLiquidLens } from "@liquidify/glass"
import {
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
} from "react"
import type { TintableControlProps } from "../../liquid-component-props"
import { resolveActiveId } from "../../shared/collection/collection"
/**
 * Tabs — a floating glass tab bar, modelled after SwiftUI TabView.
 *
 * Tabs.Item children describe each cell's label, required icon, badge, and
 * panel. Tab mode uses automatic keyboard activation and mounts only the
 * selected panel. An all-href collection renders native navigation links
 * instead, with route-owned selection and no tabpanel.
 *
 * Glass is limited to the floating bar and moving selection chip. Geometry
 * and motion use shared strip primitives and theme tokens (ADR-0003).
 *
 * @example
 * ```tsx
 * <Tabs aria-label="Main" defaultValue="home">
 *   <Tabs.Item value="home" label="Home" icon={<Icon name="house" />}>
 *     <HomePanel />
 *   </Tabs.Item>
 * </Tabs>
 * ```
 */
import { requireAccessibleName } from "../../shared/consumer-text"
import { edgeIndex, indexForNavKey, indexOf } from "../../shared/list-navigation"
import { clampDragX, indexAtX, measureStrip, offsetOf, type StripMetrics } from "../../shared/strip-geometry"
import { resolveTabItems, TabsCellContent, TabsItem } from "../../shared/tabs-items"

export type { TabsItemNavProps, TabsItemProps, TabsItemTabProps } from "../../shared/tabs-items"

import type { LabelProps } from "../../shared/text-label"
import { Thumb } from "../../shared/thumb"
import { Track } from "../../shared/track"
import { useControllableState } from "../../shared/use-controllable-state"
import { useGlideBurst } from "../../shared/use-glide-burst"
import { useStripIndicator } from "../../shared/use-strip-indicator"

export type { LiquidColor, LiquidTintValue, TintableControlProps } from "../../liquid-component-props"

/**
 * Deflate delay (ms) — the beat after the LAST activation before the magnifier
 * releases. Sized (identically to SegmentedControl's `GLIDE_DEFLATE_MS`) to
 * bracket the soft travel spring, so the bloom grows as the chip departs and
 * settles as it lands. Re-armed on every step, so a held arrow key or rapid
 * taps stay one continuous glide and deflate only once the final travel lands.
 */
const GLIDE_DEFLATE_MS = 300

/** Deadzone (px) below which a pointer move is a tap, not a drag. */
const DRAG_DEADZONE = 4

/** The selectors the shared strip geometry reads the bar's live layout through.
 * Cells are matched by class, not `[role="tab"]`, because navigation mode's
 * anchors carry no `role` — the class is the one constant across both arms. */
const TRACK_SELECTOR = ".lq-tabs-indicator-track"
const TAB_SELECTOR = ".lq-tabs-tab"

/**
 * Props for the {@link Tabs} component.
 *
 * Extends {@link TintableControlProps} narrowed to `HTMLDivElement` (the outer
 * wrapper root, charter §4) — Tabs is tintable (the selected chip/label accent)
 * but NOT sizable (spec `## Sizes`: no `size` prop, no `TabsSize` type). It adds
 * the value-bearing string controlled triad (ADR-0015), the `Tabs.Item` children
 * collection model (children role: `items`, charter §8), whole-control
 * `disabled`, and `orientation` (horizontal only in v1).
 */
export interface TabsProps extends TintableControlProps<HTMLDivElement> {
  /**
   * The tabs, rendered in order — 1..N {@link Tabs.Item} children (children
   * role: `items`). Only `Tabs.Item` children are read; any non-`Item` node (a
   * `Fragment`, a wrapper, stray text) is a **dev-mode `console.error`** and is
   * filtered in production.
   */
  readonly children: ReactNode

  /** Uniform typography overrides for string/number item labels (ADR-0028). */
  readonly labelProps?: LabelProps

  /**
   * Controlled selected-tab key. Passing this switches Tabs to controlled
   * mode: the rendered selection always reflects this value and the consumer
   * owns it via {@link TabsProps.onChange}.
   */
  readonly value?: string

  /**
   * Uncontrolled seed for the internal selection (ignored once
   * {@link TabsProps.value} is supplied). Invalid in navigation mode — a nav
   * bar's selection is route-derived, so an uncontrolled seed is a dev-mode
   * `console.error` and is ignored (an unmatched route must select nothing,
   * never fall back to the first link).
   *
   * @defaultValue the first `Tabs.Item`'s `value` (tab mode only)
   */
  readonly defaultValue?: string

  /**
   * Fires with the newly selected tab's `value` on activation. A same-value
   * activation is dropped (no-op policy, ADR-0015). In navigation mode this is
   * the SPA interception hook: when wired, a plain left-click is
   * `preventDefault()`ed and `onChange` fires with the item's identity
   * (`value ?? href`) so the consumer's router owns the transition; modified
   * clicks always navigate natively.
   */
  readonly onChange?: (value: string) => void

  /**
   * When `true`, the whole control is dimmed, removed from the tab order, and
   * all interaction is suppressed.
   */
  readonly disabled?: boolean

  /**
   * Which side of the tab bar the active tab's content (the `Tabs.Item`
   * children) is rendered on.
   *
   * `"top"` — the reference iOS arrangement: the panel sits **above** a bottom
   * tab bar. `"bottom"` — the bar leads and the panel sits **below** it, the
   * familiar web/macOS arrangement.
   *
   * The two regions are reordered in the DOM, not merely visually, so the
   * reading and focus order always match what is on screen (APG Tabs). The root
   * also stamps `data-content-placement` for styling.
   *
   * Invalid in navigation mode (no panel exists) — a dev-mode `console.error`,
   * and the prop is ignored.
   *
   * @defaultValue `"top"`
   */
  readonly contentPlacement?: "top" | "bottom"

  /**
   * Layout axis of the tab bar. Only `"horizontal"` is supported.
   * The previously accepted, nonfunctional `"vertical"` value has been removed.
   *
   * @defaultValue `"horizontal"`
   */
  readonly orientation?: "horizontal"

  /**
   * Accessible name for the bar — the `role="tablist"` in tab mode, the `<nav>`
   * landmark in navigation mode. Required (no default text).
   */
  readonly "aria-label"?: string

  /** Accessible name reference for the bar (tablist or `<nav>` landmark). */
  readonly "aria-labelledby"?: string
}

/**
 * Tabs — the glass floating tab bar of `\@liquidify/react`.
 *
 * @param props - See {@link TabsProps}.
 *
 * @remarks
 * - Named export only; no default export (ADR, biome).
 * - Tabs are `Tabs.Item` children resolved through the shared
 *   `shared/collection` contract (duplicate `value` → dev error, first wins).
 * - Selection is owned by the shared {@link useControllableState} machine
 *   (`value` / `defaultValue` / `onChange`, mirroring SegmentedControl); a
 *   same-value activation is dropped. A controlled `value` absent from the
 *   children selects nothing (no panel mounts).
 * - Keyboard follows APG Tabs (automatic activation): `ArrowLeft`/`ArrowRight`
 *   move the roving focus and select, clamping at the ends and skipping disabled
 *   tabs; `Home`/`End` jump to the first/last enabled tab; `Enter`/`Space`
 *   activate the focused tab.
 */
export const TabsRoot = /* @__PURE__ */ (() => {
  // biome-ignore lint/correctness/noComponentHookFactories: Module-level pure IIFE runs once at import; component identity stays stable across renders.
  const TabsRoot = ({
    children,
    value,
    defaultValue,
    onChange,
    disabled = false,
    contentPlacement: contentPlacementProp,
    orientation = "horizontal",
    tint,
    labelProps,
    className,
    ref,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledby,
  }: TabsProps): ReactElement => {
    if (process.env.NODE_ENV !== "production" && orientation !== "horizontal") {
      const { error: reportOrientation } = console
      reportOrientation(
        '[liquidify] Tabs: only orientation="horizontal" is supported; the supplied orientation is ignored.',
      )
    }
    const idBase = useId()
    const tabId = (itemValue: string): string => `${idBase}-tab-${itemValue}`
    const panelId = (itemValue: string): string => `${idBase}-panel-${itemValue}`

    const { navMode, items } = resolveTabItems(children, defaultValue, contentPlacementProp)
    if (!navMode) requireAccessibleName(ariaLabel, ariaLabelledby, "Tabs")
    const contentPlacement = navMode ? "top" : (contentPlacementProp ?? "top")

    const [rawValue, setSelectedValue] = useControllableState<string>({
      value,
      // Navigation mode has no uncontrolled seed: an unmatched route selects
      // nothing (chip hidden), never the first link.
      defaultValue: navMode ? undefined : (defaultValue ?? items[0]?.value),
      onChange,
      componentName: "Tabs",
      propName: "value",
    })

    // Reconcile against the live collection: a value matching no tab (a missing
    // controlled value, a bogus seed, a removed item) resolves to `undefined` —
    // nothing is selected and no panel mounts, never a silent index-0 fallback.
    // Resolution is by stable `value` (not index), so reordering the children
    // keeps the selection on the same tab.
    const activeValue = resolveActiveId(items, rawValue)
    const selectedIndex = activeValue === undefined ? -1 : indexOf(items, activeValue)
    const selectedItem = selectedIndex >= 0 ? items[selectedIndex] : undefined
    // The single roving `Tab` stop: the selected tab, or the first enabled tab
    // when nothing is selected, so the tablist is always reachable.
    const rovingIndex = selectedIndex >= 0 ? selectedIndex : edgeIndex(items, 1)

    // Fixed regular-glass bar, shared by the tablist and native nav modes.
    const barRef = useRef<HTMLElement | null>(null)
    const {
      props: { className: glassClassName, ...glassAttrs },
    } = useGlass({ material: "regular", perf: "high" })

    // The selection chip — the only moving glass. Bound to the liquid-lens
    // controller so it glides between tabs on activation (same magnification
    // family + preset as SegmentedControl/Picker's segmented pill).
    const chipRef = useRef<HTMLDivElement>(null)
    const lens = useLiquidLens(chipRef, { shape: "pill", ...LENS_PRESETS.segmented })

    // Measure actual cell boxes, including CSS gaps/padding; zero-size layouts
    // disarm dragging without disturbing tap or keyboard selection.
    const measure = (): StripMetrics | null => measureStrip(barRef.current, TRACK_SELECTOR, TAB_SELECTOR)

    // Gesture state is separate from the accepted selection. The indicator
    // hook always settles against the latest committed value after release.
    const drag = useRef({
      active: false,
      moved: false,
      startX: 0,
      x: 0,
      pointerId: null as number | null,
      target: null as HTMLElement | null,
      requested: undefined as string | undefined,
    })
    const pointerActive = useRef(false)
    const settleTimer = useRef(0)
    const settle = useStripIndicator(barRef, lens, selectedIndex, drag)
    const scheduleSettle = useCallback((): void => {
      window.clearTimeout(settleTimer.current)
      settleTimer.current = window.setTimeout(() => {
        pointerActive.current = false
        settle()
      }, 0)
    }, [settle])

    const releaseCapture = useCallback((): void => {
      const { target, pointerId } = drag.current
      drag.current.pointerId = null
      drag.current.target = null
      if (pointerId !== null && target?.hasPointerCapture?.(pointerId)) target.releasePointerCapture(pointerId)
    }, [])
    useEffect(
      () => () => {
        window.clearTimeout(settleTimer.current)
        drag.current.active = false
        pointerActive.current = false
        releaseCapture()
      },
      [releaseCapture],
    )

    // Bloom bookkeeping — the SegmentedControl gesture model, owned by the shared
    // burst coalescer: `grab()` once at the start of a burst (press, or the first
    // arrow of a run), then a debounced `release()` a beat after the last
    // activation, so one continuous glide reads as one continuous magnifier
    // rather than a flicker per step. `gliding` is mirrored into render state so
    // the bar can stamp `data-state="dragging"` mid-glide (spec ## States).
    const { gliding, bloom, scheduleDeflate, endBurst } = useGlideBurst(lens, GLIDE_DEFLATE_MS)

    const cancelPointer = useCallback((): void => {
      drag.current.active = false
      releaseCapture()
      endBurst()
      scheduleSettle()
    }, [releaseCapture, endBurst, scheduleSettle])
    useEffect(() => {
      if (disabled && drag.current.pointerId !== null) cancelPointer()
    }, [disabled, cancelPointer])

    const focusTab = (index: number): void => {
      barRef.current?.querySelectorAll<HTMLElement>(TAB_SELECTOR)[index]?.focus()
    }

    // Request selection without owning animation. Disabled/same-value requests
    // are suppressed; repeated pointer requests are coalesced per destination.
    const commit = (index: number): void => {
      if (disabled) return
      const item = items[index]
      if (item === undefined || item.disabled) return
      if (pointerActive.current && drag.current.requested === item.value) return
      if (pointerActive.current) drag.current.requested = item.value
      setSelectedValue(item.value)
    }

    // A complete one-shot activation (click, keyboard, assistive tech): bloom →
    // glide → settle, exactly as SegmentedControl. The selection effect above
    // drives `moveTo`; the debounced deflate brackets the whole travel.
    const activate = (index: number): void => {
      if (disabled) return
      bloom()
      commit(index)
      scheduleDeflate()
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number): void => {
      if (disabled) return
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault()
        activate(index)
        return
      }
      // Roving-focus navigation (automatic activation). Unhandled keys leave
      // `next` at the current index and fall through to the no-move guard below.
      const next = indexForNavKey(items, index, event.key)
      if (next === index || next < 0) return
      event.preventDefault()
      activate(next)
      focusTab(next)
    }

    // DOM order follows contentPlacement; each value owns a distinct panel.
    const panel = !navMode && selectedItem !== undefined && (
      <div
        key={`panel-${selectedItem.value}`}
        role="tabpanel"
        id={panelId(selectedItem.value)}
        aria-labelledby={tabId(selectedItem.value)}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the WAI-ARIA APG Tabs pattern requires the tabpanel to be a tabIndex=0 focus stop after the tablist (spec ## Accessibility) — a semantic, mandated tab-order entry, not a stray tabindex on decorative content.
        tabIndex={0}
        className="lq-tabs-panel"
      >
        {selectedItem.content}
      </div>
    )

    // Navigation-mode bar: a <nav> landmark of real anchors. No tablist/tab
    // roles, no tabpanel, no roving tabindex (APG navigation: every link is a
    // natural tab stop), and no drag handlers — dragging would fight native link
    // gestures (middle-click autoscroll, link drag, long-press). The chip still
    // glides: the selection effect above repositions it whenever the controlled
    // `value` (the consumer's route) changes.
    const navBar = (
      <nav
        key="bar"
        {...glassAttrs}
        ref={(node) => {
          barRef.current = node
        }}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        data-state={disabled ? "disabled" : gliding ? "dragging" : "idle"}
        data-count={items.length}
        data-has-selection={selectedIndex >= 0 || undefined}
        className={["lq-tabs-bar", glassClassName].filter(Boolean).join(" ")}
        onPointerDown={(event: PointerEvent<HTMLElement>) => {
          // Press feel only: the magnifier lifts on press exactly as tab mode,
          // but no capture, no drag, no commit — selection belongs to the click
          // contract below, so every native link gesture stays untouched.
          if (disabled) return
          const cell = (event.target as Element | null)?.closest?.(TAB_SELECTOR) ?? null
          if (cell === null || cell.getAttribute("aria-disabled") === "true") return
          bloom()
          scheduleDeflate()
        }}
      >
        <Track className="lq-tabs-indicator-track">
          <Thumb ref={chipRef} className="lq-tabs-chip" coatClassName="lq-tabs-coat" />
        </Track>
        {items.map((item, index) => {
          const selected = index === selectedIndex
          return (
            <a
              key={item.value}
              href={item.href}
              aria-current={selected ? "page" : undefined}
              aria-disabled={disabled || item.disabled || undefined}
              data-tint={tint ?? "accent"}
              data-selected={selected || undefined}
              tabIndex={disabled ? -1 : undefined}
              className="lq-tabs-tab"
              onClick={(event: MouseEvent<HTMLAnchorElement>) => {
                // The navigation click contract (spec ## Interaction):
                //   disabled            → suppressed (anchors have no native disabled)
                //   modified click      → fully native (new tab / window / download)
                //   onChange/controlled → intercepted; the consumer's router routes
                //   otherwise           → native navigation (MPA-friendly)
                if (disabled || item.disabled) {
                  event.preventDefault()
                  return
                }
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
                if (onChange === undefined && value === undefined) return
                event.preventDefault()
                activate(index)
              }}
            >
              {<TabsCellContent item={item} labelProps={labelProps} />}
            </a>
          )
        })}
      </nav>
    )

    const tabBar = (
      <div
        key="bar"
        {...glassAttrs}
        ref={(node) => {
          barRef.current = node
        }}
        role="tablist"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        data-state={disabled ? "disabled" : gliding ? "dragging" : "idle"}
        // The live tab count drives the chip's per-cell width in CSS (the
        // SegmentedControl precedent) — no px geometry is re-encoded in JS.
        data-count={items.length}
        data-has-selection={selectedIndex >= 0 || undefined}
        className={["lq-tabs-bar", glassClassName].filter(Boolean).join(" ")}
        onPointerDown={(event: PointerEvent<HTMLDivElement>) => {
          if (disabled || event.button !== 0 || pointerActive.current) return
          const tab = (event.target as Element | null)?.closest?.(TAB_SELECTOR) ?? null
          if (tab === null) return
          const index = Array.from(event.currentTarget.querySelectorAll(TAB_SELECTOR)).indexOf(tab)
          if (index < 0 || items[index]?.disabled) return
          window.clearTimeout(settleTimer.current)
          pointerActive.current = true
          drag.current = {
            active: false,
            moved: false,
            startX: event.clientX,
            x: 0,
            pointerId: event.pointerId,
            target: event.currentTarget,
            requested: undefined,
          }
          // The magnifier lifts on PRESS, before the click would commit.
          bloom()
          const m = measure()
          // iOS semantics (spec ## Interaction): a drag begins only when the
          // press lands on the ALREADY-SELECTED tab — the chip is what you
          // grab. A press anywhere else is a plain tap-select.
          if (m !== null && index === selectedIndex) {
            event.currentTarget.setPointerCapture(event.pointerId)
            drag.current.active = true
            drag.current.x = offsetOf(index, m)
          }
          commit(index)
        }}
        onPointerMove={(event: PointerEvent<HTMLDivElement>) => {
          const gesture = drag.current
          if (disabled || !gesture.active || event.pointerId !== gesture.pointerId) return
          if (!gesture.moved && Math.abs(event.clientX - gesture.startX) < DRAG_DEADZONE) return
          const m = measure()
          /* v8 ignore next -- unmeasurable layout disarms the drag at pointerdown, so this is unreachable in jsdom */
          if (m === null) return
          gesture.moved = true
          gesture.x = clampDragX(event.clientX, m, gesture.x)
          // The chip tracks the finger 1:1 (stiff follow spring) while the
          // selection updates live under it — SegmentedControl's drag exactly.
          lens?.moveTo(gesture.x, { follow: true })
          commit(indexAtX(event.clientX, m))
        }}
        onPointerUp={(event: PointerEvent<HTMLDivElement>) => {
          const gesture = drag.current
          if (event.pointerId !== gesture.pointerId) return
          const moved = gesture.active && gesture.moved
          gesture.active = false
          if (!disabled && moved) {
            const metrics = measure()
            if (metrics !== null) commit(indexAtX(event.clientX, metrics))
          }
          releaseCapture()
          if (moved) endBurst()
          else scheduleDeflate()
          // The trailing click is suppressed until the next task; that task
          // then reads the latest parent commit instead of the pointer target.
          scheduleSettle()
        }}
        onPointerCancel={cancelPointer}
        onLostPointerCapture={() => {
          if (drag.current.pointerId !== null) cancelPointer()
        }}
      >
        <Track className="lq-tabs-indicator-track">
          <Thumb ref={chipRef} className="lq-tabs-chip" coatClassName="lq-tabs-coat" />
        </Track>
        {items.map((item, index) => {
          const selected = index === selectedIndex
          return (
            <button
              key={item.value}
              type="button"
              role="tab"
              id={tabId(item.value)}
              aria-selected={selected}
              aria-controls={selected ? panelId(item.value) : undefined}
              aria-disabled={disabled || item.disabled || undefined}
              disabled={item.disabled || undefined}
              data-tint={tint ?? "accent"}
              data-selected={selected || undefined}
              tabIndex={disabled ? -1 : index === rovingIndex ? 0 : -1}
              className="lq-tabs-tab"
              // Pointer gestures are owned by the bar's handlers (which set
              // `pointerActive`); this fires only for non-pointer activation —
              // assistive tech, or a synthetic `.click()`.
              onClick={() => {
                if (pointerActive.current) return
                activate(index)
              }}
              onKeyDown={(event) => handleKeyDown(event, index)}
            >
              {<TabsCellContent item={item} labelProps={labelProps} />}
            </button>
          )
        })}
      </div>
    )

    const bar = navMode ? navBar : tabBar

    return (
      <div
        ref={ref}
        data-orientation="horizontal"
        data-content-placement={contentPlacement}
        data-mode={navMode ? "navigation" : undefined}
        data-disabled={disabled || undefined}
        aria-disabled={disabled || undefined}
        className={["lq-tabs", className].filter(Boolean).join(" ")}
      >
        {contentPlacement === "top" ? [panel, bar] : [bar, panel]}
      </div>
    )
  }
  TabsRoot.displayName = "Tabs"
  return TabsRoot
})()

/**
 * Tabs — the glass floating tab bar of `\@liquidify/react`, exposed as a
 * compound component: the callable root plus the {@link Tabs.Item} tab accessor.
 * Tabs are described as `Tabs.Item` children (there is no `items` data-array
 * prop), each carrying its own panel content as `children`.
 *
 * @example
 * ```tsx
 * <Tabs aria-label="Main" defaultValue="home" onChange={setTab}>
 *   <Tabs.Item value="home" label="Home" icon={<Icon name="house" />}>
 *     <HomePanel />
 *   </Tabs.Item>
 *   <Tabs.Item value="alerts" label="Alerts" icon={<Icon name="bell" />} badge="!">
 *     <AlertsPanel />
 *   </Tabs.Item>
 * </Tabs>
 * ```
 */
export const Tabs = /* @__PURE__ */ Object.assign(TabsRoot, {
  Item: TabsItem,
})
