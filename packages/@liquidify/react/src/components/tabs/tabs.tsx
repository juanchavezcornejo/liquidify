"use client"

/**
 * Tabs — the floating glass tab bar of the `\@liquidify/react` package.
 *
 * The web analogue of SwiftUI `TabView { … }` with per-tab
 * `.tabItem { Label(_, systemImage:) }` and `.badge(_:)` — the iOS-26 floating
 * glass bottom **tab bar** (demo-app screen "Tab Bar", LQ-719). Exactly one tab
 * is selected at a time; selecting a tab reveals its content panel and glides
 * the selection chip behind it.
 *
 * Renders Apple's Liquid Glass material via the CSS/SVG glass engine (ADR-0009).
 * Following the reference, glass appears on the **moving / floating elements
 * only**: the floating bar (`regular`, via {@link useGlass}) and the gliding
 * selection chip (`clear`, via the shared {@link Thumb}). The tab buttons and
 * the content panel are not glass — identical framing to Picker.
 *
 * @remarks
 * Spec: LQ-719. The public shape mirrors {@link SegmentedControl}: a compound
 * component whose tabs are described as `Tabs.Item` **children** (children role:
 * `items`, charter §8) resolved through the shared `shared/collection` contract —
 * there is no `items` data-array prop. Each `Tabs.Item` carries the tab's `label`
 * and `icon` (+ an optional `badge`) and **its own panel content as `children`**,
 * mirroring SwiftUI, where `.tabItem` modifies the content view. Tabs owns both
 * the `role="tablist"` bar and the `role="tabpanel"` region, mounting only the
 * active item's children.
 *
 * `icon` is **required**, not optional: the reference tab bar is
 * `Label(_, systemImage:)` in every section of both demo screens, and a bar
 * whose cells are captions alone is a different control (a SegmentedControl).
 * Requiring it at the type level keeps the cell geometry uniform — every tab is
 * a glyph stacked **above** its label, and every badge pins to that glyph's
 * top-right corner with no collapsed-slot fallback to style.
 *
 * Geometry, colour, and motion resolve entirely through `var(--lq-*)` tokens via
 * `data-*` attribute selectors — no raw units in source (ADR-0003 / ADR-0025).
 * Selection follows APG Tabs with **automatic activation** (arrow keys move
 * focus and select), matching the iOS tap-to-switch feel.
 *
 * @example
 * ```tsx
 * <Tabs aria-label="Main" defaultValue="home" onChange={setTab}>
 *   <Tabs.Item value="home" label="Home" icon={<Icon name="house" />}>
 *     <HomePanel />
 *   </Tabs.Item>
 *   <Tabs.Item value="inbox" label="Inbox" icon={<Icon name="tray" />} badge={8}>
 *     <InboxPanel />
 *   </Tabs.Item>
 * </Tabs>
 * ```
 */
import { LENS_PRESETS, useGlass, useLiquidLens } from "@liquidify/glass"
import {
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
} from "react"
import type { TintableControlProps } from "../../liquid-component-props"
import { resolveActiveId, resolveCollection } from "../../shared/collection/collection"
import { readItemChildren } from "../../shared/collection/item-children"
import { edgeIndex, indexForNavKey, indexOf } from "../../shared/list-navigation"
import { clampDragX, indexAtX, measureStrip, offsetOf, type StripMetrics } from "../../shared/strip-geometry"
import { TextLabel } from "../../shared/text-label"
import { Thumb } from "../../shared/thumb"
import { Track } from "../../shared/track"
import { useControllableState } from "../../shared/use-controllable-state"
import { useGlideBurst } from "../../shared/use-glide-burst"

export type { LiquidColor, LiquidTintValue, TintableControlProps } from "../../liquid-component-props"

/**
 * Props for {@link Tabs.Item} — one tab of a {@link Tabs}, supplied as a child.
 *
 * `value` is the stable controlled key AND the collection identity (§16.6);
 * `label` + `icon` (+ an optional `badge`) paint the tab button in the bar;
 * `children` is the panel content Tabs mounts while this tab is selected.
 */
export interface TabsItemProps {
  /**
   * Stable, **unique** key — the collection identity (§16.6) AND the controlled
   * value committed when this tab is selected. Resolved through the shared
   * `shared/collection` contract; duplicate `value`s across `.Item`s are a
   * dev-mode `console.error` (first wins, later duplicates are dropped).
   * Identity is `value`, never the label, so two tabs may share a visible label.
   */
  readonly value: string

  /** Visible tab label, routed through `Text` (`variant="caption"`). */
  readonly label: ReactNode

  /**
   * **Required** glyph shown **above** the label — the SwiftUI
   * `Label(_, systemImage:)` analogue, which the reference never omits. Sized by
   * `--lq-tabs-icon-size` and coloured by the cell's own state colour
   * (label-primary at rest, the tint when selected), so glyph and caption lift
   * together. Rendered `aria-hidden`: the tab's accessible name is its `label`.
   */
  readonly icon: ReactNode

  /**
   * Optional badge value — a red notification capsule pinned to the icon's
   * top-right corner (`.badge(_:)` analogue). Accepts a number (`8`) or a
   * string (`"!"`), mirroring SwiftUI's two `.badge` overloads.
   */
  readonly badge?: number | string

  /** When `true`, this tab is greyed, ignores taps, and is keyboard-skipped. */
  readonly disabled?: boolean

  /** The panel content Tabs mounts when this tab is selected. */
  readonly children?: ReactNode
}

/**
 * One tab of a {@link Tabs}, passed as a child via the compound accessor
 * `Tabs.Item`.
 *
 * A typed marker — it renders **nothing** on its own. The parent {@link Tabs}
 * reads each child's {@link TabsItemProps} (via `Children.toArray`, filtering to
 * `type === Tabs.Item`) to build the tab buttons, drive the lens, and mount the
 * active panel. This is the only way to describe tabs; there is no `items`
 * data-array prop.
 *
 * @example
 * ```tsx
 * <Tabs.Item value="home" label="Home" icon={<Icon name="house" />}>
 *   <HomePanel />
 * </Tabs.Item>
 * ```
 */
const TabsItem = (_props: TabsItemProps): null => null
TabsItem.displayName = "Tabs.Item"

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

/** The selectors the shared strip geometry reads the bar's live layout through. */
const TRACK_SELECTOR = ".lq-tabs-indicator-track"
const TAB_SELECTOR = '[role="tab"]'

/**
 * Internal resolved tab model — one tab read off a {@link Tabs.Item} child (its
 * `content` is the child's `children`). Not part of the public surface.
 *
 * Carries `id` (mirroring `value`) so the model is both a `NavItem`
 * (`shared/list-navigation`) and a `CollectionItem` (`shared/collection`): the
 * `value` IS the collection identity (§16.6), so no separate `id` prop is added
 * to the public surface — the two fields are the same string.
 */
interface Tab {
  readonly id: string
  readonly value: string
  readonly label: ReactNode
  readonly icon: ReactNode
  readonly badge?: number | string
  readonly disabled?: boolean
  readonly content: ReactNode
}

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

  /**
   * Controlled selected-tab key. Passing this switches Tabs to controlled
   * mode: the rendered selection always reflects this value and the consumer
   * owns it via {@link TabsProps.onChange}.
   */
  readonly value?: string

  /**
   * Uncontrolled seed for the internal selection (ignored once
   * {@link TabsProps.value} is supplied).
   *
   * @defaultValue the first `Tabs.Item`'s `value`
   */
  readonly defaultValue?: string

  /**
   * Fires with the newly selected tab's `value` on activation. A same-value
   * activation is dropped (no-op policy, ADR-0015).
   */
  readonly onChange?: (value: string) => void

  /**
   * When `true`, the whole control is dimmed, removed from the tab order, and
   * all interaction is suppressed.
   */
  readonly disabled?: boolean

  /**
   * Layout axis of the tab bar. Only `"horizontal"` is implemented in v1
   * (spec `## Out of scope`); the root still stamps `data-orientation`.
   *
   * @defaultValue `"horizontal"`
   */
  readonly orientation?: "horizontal" | "vertical"

  /** Accessible name for the `role="tablist"` bar — required (no default text). */
  readonly "aria-label"?: string

  /** Accessible name reference for the `role="tablist"` bar. */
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
const TabsRoot = ({
  children,
  value,
  defaultValue,
  onChange,
  disabled = false,
  orientation = "horizontal",
  tint,
  className,
  ref,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
}: TabsProps): ReactElement => {
  const idBase = useId()
  const tabId = (itemValue: string): string => `${idBase}-tab-${itemValue}`
  const panelId = (itemValue: string): string => `${idBase}-panel-${itemValue}`

  // Read the tabs off the Tabs.Item children (each marker's props ARE its tab,
  // and its `children` ARE that tab's panel). Only `.Item` children count; any
  // other node is a dev-mode error (charter §8 `items` role) and is filtered.
  //
  // `value` IS the collection identity (§16.6): map it to `id` at this call site
  // (no separate `id` prop) and run `resolveCollection` — dev-validated
  // duplicate-`value` rejection, first-wins in every environment.
  const items: readonly Tab[] = resolveCollection(
    readItemChildren<TabsItemProps>(children, TabsItem, "Tabs").map((item) => ({
      id: item.value,
      value: item.value,
      label: item.label,
      icon: item.icon,
      badge: item.badge,
      disabled: item.disabled,
      content: item.children,
    })),
    "Tabs",
  )

  const [rawValue, setSelectedValue] = useControllableState<string>({
    value,
    defaultValue: defaultValue ?? items[0]?.value,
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

  // The floating bar IS the `regular` glass surface (the frosted chrome pill);
  // the moving chip keeps its own `clear`/`high` glass via <Thumb>. `material` /
  // `perf` are fixed engine details here (no public prop, ADR-0016/0023).
  const barRef = useRef<HTMLDivElement>(null)
  const {
    props: { className: glassClassName, ...glassAttrs },
  } = useGlass({ material: "regular", perf: "high" })

  // The selection chip — the only moving glass. Bound to the liquid-lens
  // controller so it glides between tabs on activation (same magnification
  // family + preset as SegmentedControl/Picker's segmented pill).
  const chipRef = useRef<HTMLDivElement>(null)
  const lens = useLiquidLens(chipRef, { shape: "pill", ...LENS_PRESETS.segmented })
  const seeded = useRef(false)

  // The bar's live layout, read through the shared strip geometry: every chip
  // offset follows the *actual* tab boxes — so it honours the bar's
  // `--lq-tabs-pad` inset and inter-tab `--lq-tabs-gap` — instead of an even
  // `barWidth / N` split that lands the chip short of every non-first tab. No
  // length is re-encoded in JS. `null` (an unmeasurable jsdom layout) disarms
  // dragging without disturbing tap / keyboard selection.
  const measure = (): StripMetrics | null => measureStrip(barRef.current, TRACK_SELECTOR, TAB_SELECTOR)

  // The chip's resting px target for a tab index. Memoised: the selection
  // effect below depends on it.
  const chipOffset = useCallback((index: number): number => {
    const m = measureStrip(barRef.current, TRACK_SELECTOR, TAB_SELECTOR)
    return m === null ? 0 : offsetOf(index, m)
  }, [])

  // A drag spans multiple events, so it lives in a ref (updates must not
  // re-render mid-gesture). `moved` separates a tap from a drag; `x` carries the
  // live chip-offset px the lens is tracking. `pointerActive` is true between
  // pointerdown and just after pointerup so the trailing synthetic click is
  // ignored — the pointer handlers own selection for pointer gestures, exactly
  // as SegmentedControl guards its native radio `change`.
  const drag = useRef({ active: false, moved: false, startX: 0, x: 0 })
  const pointerActive = useRef(false)

  // Seed the chip immediately on mount, then glide it on every later selection
  // change (a parent-driven controlled value repositions it too). No selection →
  // leave the chip where it is. `prefers-reduced-motion` is honoured by the
  // engine idle mode (the chip cuts instead of gliding) — no component work.
  useEffect(() => {
    // Mid-drag the chip tracks the finger 1:1 via the follow spring; letting
    // this effect also fire would snap it to the cell centre on every step and
    // fight the gesture.
    if (lens === null || selectedIndex < 0 || drag.current.active) return
    lens.moveTo(chipOffset(selectedIndex), { immediate: !seeded.current })
    seeded.current = true
  }, [lens, selectedIndex, chipOffset])

  // Bloom bookkeeping — the SegmentedControl gesture model, owned by the shared
  // burst coalescer: `grab()` once at the start of a burst (press, or the first
  // arrow of a run), then a debounced `release()` a beat after the last
  // activation, so one continuous glide reads as one continuous magnifier
  // rather than a flicker per step. `gliding` is mirrored into render state so
  // the bar can stamp `data-state="dragging"` mid-glide (spec ## States).
  const { gliding, bloom, scheduleDeflate, endBurst } = useGlideBurst(lens, GLIDE_DEFLATE_MS)

  const focusTab = (index: number): void => {
    barRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[index]?.focus()
  }

  // Commit a selection request for the tab at `index`. The whole-control
  // `disabled` guard hard-returns (charter §3 every-handler suppression); the
  // shared machine drops a same-value request (no `onChange`). Per-item disabled
  // tabs never reach here — the native `disabled` attribute blocks their click
  // and the navigation helpers skip them.
  // Selection only — no bloom, no deflate. The pointer path drives its own
  // bloom/deflate around a whole gesture, so it commits through this.
  const commit = (index: number): void => {
    if (disabled) return
    const item = items[index]
    if (item === undefined || item.disabled) return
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

  return (
    <div
      ref={ref}
      data-orientation={orientation}
      data-disabled={disabled || undefined}
      aria-disabled={disabled || undefined}
      className={["lq-tabs", className].filter(Boolean).join(" ")}
    >
      {selectedItem !== undefined && (
        <div
          role="tabpanel"
          id={panelId(selectedItem.value)}
          aria-labelledby={tabId(selectedItem.value)}
          // biome-ignore lint/a11y/noNoninteractiveTabindex: the WAI-ARIA APG Tabs pattern requires the tabpanel to be a tabIndex=0 focus stop after the tablist (spec ## Accessibility) — a semantic, mandated tab-order entry, not a stray tabindex on decorative content.
          tabIndex={0}
          className="lq-tabs-panel"
        >
          {selectedItem.content}
        </div>
      )}
      <div
        {...glassAttrs}
        ref={barRef}
        role="tablist"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        data-state={disabled ? "disabled" : gliding ? "dragging" : "idle"}
        // The live tab count drives the chip's per-cell width in CSS (the
        // SegmentedControl precedent) — no px geometry is re-encoded in JS.
        data-count={items.length}
        className={["lq-tabs-bar", glassClassName].filter(Boolean).join(" ")}
        onPointerDown={(event: PointerEvent<HTMLDivElement>) => {
          if (disabled) return
          const tab = (event.target as Element | null)?.closest?.('[role="tab"]') ?? null
          if (tab === null) return
          const index = Array.from(event.currentTarget.querySelectorAll('[role="tab"]')).indexOf(tab)
          if (index < 0 || items[index]?.disabled) return
          pointerActive.current = true
          // The magnifier lifts on PRESS, before the click would commit.
          bloom()
          const m = measure()
          // iOS semantics (spec ## Interaction): a drag begins only when the
          // press lands on the ALREADY-SELECTED tab — the chip is what you
          // grab. A press anywhere else is a plain tap-select.
          if (m !== null && index === selectedIndex) {
            event.currentTarget.setPointerCapture(event.pointerId)
            drag.current = { active: true, moved: false, startX: event.clientX, x: offsetOf(index, m) }
          }
          commit(index)
        }}
        onPointerMove={(event: PointerEvent<HTMLDivElement>) => {
          const gesture = drag.current
          if (!gesture.active) return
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
          if (gesture.active) {
            gesture.active = false
            const m = measure()
            if (gesture.moved && m !== null) {
              const target = indexAtX(event.clientX, m)
              // A release over a disabled tab snaps the chip back to the live
              // selection rather than stranding it there.
              if (items[target]?.disabled === true) {
                if (selectedIndex >= 0) lens?.moveTo(offsetOf(selectedIndex, m))
              } else {
                commit(target)
                lens?.moveTo(offsetOf(target, m))
              }
              // The finger lifting IS the end of the gesture: deflate now.
              endBurst()
            } else {
              scheduleDeflate()
            }
          } else {
            scheduleDeflate()
          }
          // Let the trailing click see pointerActive=true so it is ignored, then
          // clear the flag on the next macrotask.
          window.setTimeout(() => {
            pointerActive.current = false
          }, 0)
        }}
        onPointerCancel={() => {
          drag.current.active = false
          pointerActive.current = false
          endBurst()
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
              {/* The label leads in the DOM so the tab announces "Watch Now, 8"
                  (label then badge, per spec ## Accessibility) — the icon slot
                  is lifted ABOVE it visually by `order` in styles.css, since
                  the glyph is `aria-hidden` and contributes no reading order. */}
              <TextLabel variant="caption" color="inherit" className="lq-tabs-label">
                {item.label}
              </TextLabel>
              {/* One fixed structure for every tab: `icon` is required, so the
                  glyph span is never empty and the slot is always the badge's
                  positioned anchor — the badge pins to the glyph's top-right
                  corner, with no icon-absent branch in JSX or in CSS. */}
              <span className="lq-tabs-icon-slot">
                <span aria-hidden="true" className="lq-tabs-icon">
                  {item.icon}
                </span>
                {item.badge != null && <span className="lq-tabs-badge">{item.badge}</span>}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
TabsRoot.displayName = "Tabs"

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
export const Tabs = Object.assign(TabsRoot, {
  Item: TabsItem,
})
