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
 * Spec: LQ-719. Public name resolved iOS-faithful-first by the orchestrator
 * (Q1/Q2/Q7 — see `spec.md` header note): the React export is `Tabs` (the board
 * ticket keeps its "TabBar" title), the API is the `items`-array model mirroring
 * Picker, and the component owns both the `role="tablist"` bar and the
 * `role="tabpanel"` region (each `items[i]` supplies `content`, Tabs mounts only
 * the active panel). Geometry, colour, and motion resolve entirely through
 * `var(--lq-*)` tokens via `data-*` attribute selectors — no raw units in source
 * (ADR-0003 / ADR-0025). Selection follows APG Tabs with **automatic
 * activation** (arrow keys move focus and select), matching the iOS
 * tap-to-switch feel.
 *
 * @example
 * ```tsx
 * <Tabs
 *   aria-label="Main"
 *   items={[
 *     { value: "watch-now", label: "Watch Now", content: <WatchNow /> },
 *     { value: "library", label: "Library", badge: 8, content: <Library /> },
 *     { value: "search", label: "Search", content: <Search /> },
 *   ]}
 *   defaultValue="watch-now"
 *   onChange={setTab}
 * />
 * ```
 */
import { LENS_PRESETS, useGlass, useLiquidLens } from "@liquidify/glass"
import { type KeyboardEvent, type ReactElement, type ReactNode, useCallback, useEffect, useId, useRef } from "react"
import type { TintableControlProps } from "../../liquid-component-props"
import { edgeIndex, indexOf, stepIndex } from "../../shared/list-navigation"
import { TextLabel } from "../../shared/text-label"
import { Thumb } from "../../shared/thumb"
import { Track } from "../../shared/track"
import { useControllableState } from "../../shared/use-controllable-state"

export type { LiquidColor, LiquidTintValue, TintableControlProps } from "../../liquid-component-props"

/**
 * One tab in the {@link Tabs} value-select + content model.
 *
 * `value` is the stable identity (spec audit §16.6); `label`/`icon`/`badge`
 * feed the tab button; `content` is the panel Tabs mounts when this tab is
 * selected.
 */
export interface TabItem {
  /** Stable key — the controlled value committed when this tab is selected. */
  readonly value: string
  /** Visible tab label, routed through `Text` (`variant="caption"`). */
  readonly label: ReactNode
  /** Optional leading icon (the SwiftUI `systemImage:` analogue). */
  readonly icon?: ReactNode
  /** Optional badge value — a red notification capsule (`.badge(_:)` analogue). */
  readonly badge?: number | string
  /** When `true`, this tab is greyed, ignores taps, and is keyboard-skipped. */
  readonly disabled?: boolean
  /** The panel content Tabs mounts when this tab is selected. */
  readonly content: ReactNode
}

/**
 * Props for the {@link Tabs} component.
 *
 * Extends {@link TintableControlProps} narrowed to `HTMLDivElement` (the outer
 * wrapper root, charter §4) — Tabs is tintable (the selected chip/label accent)
 * but NOT sizable (spec `## Sizes`: no `size` prop, no `TabsSize` type). It adds
 * the value-bearing string controlled triad (ADR-0015), the `items` collection
 * model (children role: none, charter §8), whole-control `disabled`, and
 * `orientation` (horizontal only in v1).
 */
export interface TabsProps extends TintableControlProps<HTMLDivElement> {
  /** The tabs, rendered in order. At least one item is required. */
  readonly items: readonly TabItem[]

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
   * @defaultValue `items[0].value`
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
 * - Selection is owned by the shared {@link useControllableState} machine
 *   (`value` / `defaultValue` / `onChange`, mirroring Picker); a same-value
 *   activation is dropped. Duplicate item `value`s dev-error (first match wins);
 *   a controlled `value` absent from `items` selects nothing (no panel mounts).
 * - Keyboard follows APG Tabs (automatic activation): `ArrowLeft`/`ArrowRight`
 *   move the roving focus and select, clamping at the ends and skipping disabled
 *   tabs; `Home`/`End` jump to the first/last enabled tab; `Enter`/`Space`
 *   activate the focused tab.
 */
export const Tabs = ({
  items,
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

  // Dev-only integrity check: item `value` is the stable identity, so a
  // duplicate is a consumer bug (the derived ids collide and selection is
  // ambiguous). Warn in dev; production silently keeps the first match (the
  // `indexOf` resolution below).
  if (process.env.NODE_ENV !== "production") {
    const seen = new Set<string>()
    for (const item of items) {
      if (seen.has(item.value)) {
        // Read off `console` at call time so test spies on `console.error`
        // observe it (an intentional diagnostic, not stray debug output).
        const { error: reportDuplicate } = console
        reportDuplicate(
          `Tabs: duplicate item value \`${item.value}\`. Each \`items[i].value\` must be unique — the first match wins.`,
        )
      }
      seen.add(item.value)
    }
  }

  const [selectedValue, setSelectedValue] = useControllableState<string>({
    value,
    defaultValue: defaultValue ?? items[0]?.value,
    onChange,
    componentName: "Tabs",
    propName: "value",
  })

  // Resolve selection by stable `value` (not index) so reordering `items` keeps
  // the selection on the same tab; -1 means "no selection" (a controlled value
  // absent from `items`) — nothing is selected and no panel mounts.
  const selectedIndex = indexOf(items, selectedValue)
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
  const chipRef = useRef<HTMLSpanElement>(null)
  const lens = useLiquidLens(chipRef, { shape: "pill", ...LENS_PRESETS.segmented })
  const seeded = useRef(false)

  // The chip's px target, measured off the live layout: the selected tab
  // button's left edge relative to the chip track. This follows the *actual*
  // button box — so it honours the bar's `--lq-tabs-pad` inset and inter-tab
  // `--lq-tabs-gap` — instead of an even `barWidth / N` split that lands the
  // chip short of every non-first tab. No length is re-encoded in JS: both
  // offsets come straight from the DOM.
  const chipOffset = useCallback((index: number): number => {
    const bar = barRef.current
    const track = bar?.querySelector<HTMLElement>(".lq-tabs-indicator-track")
    const tab = bar?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[index]
    const barBox = bar?.getBoundingClientRect()
    if (track == null || tab == null || barBox === undefined || barBox.width === 0) return 0
    /* v8 ignore next -- browser-only measured geometry; jsdom returns 0-width rects so the width===0 fallback above is what tests exercise */
    return tab.getBoundingClientRect().left - track.getBoundingClientRect().left
  }, [])

  // Seed the chip immediately on mount, then glide it on every later selection
  // change (a parent-driven controlled value repositions it too). No selection →
  // leave the chip where it is. `prefers-reduced-motion` is honoured by the
  // engine idle mode (the chip cuts instead of gliding) — no component work.
  useEffect(() => {
    if (lens === null || selectedIndex < 0) return
    lens.moveTo(chipOffset(selectedIndex), { immediate: !seeded.current })
    seeded.current = true
  }, [lens, selectedIndex, chipOffset])

  const focusTab = (index: number): void => {
    barRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[index]?.focus()
  }

  // Commit a selection request for the tab at `index`. The whole-control
  // `disabled` guard hard-returns (charter §3 every-handler suppression); the
  // shared machine drops a same-value request (no `onChange`). Per-item disabled
  // tabs never reach here — the native `disabled` attribute blocks their click
  // and the navigation helpers skip them.
  const activate = (index: number): void => {
    if (disabled) return
    const item = items[index]
    if (item !== undefined) setSelectedValue(item.value)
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
    let next = index
    if (event.key === "ArrowRight") next = stepIndex(items, index, 1)
    else if (event.key === "ArrowLeft") next = stepIndex(items, index, -1)
    else if (event.key === "Home") next = edgeIndex(items, 1)
    else if (event.key === "End") next = edgeIndex(items, -1)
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
        data-state={disabled ? "disabled" : "idle"}
        className={["lq-tabs-bar", glassClassName].filter(Boolean).join(" ")}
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
              onClick={() => activate(index)}
              onKeyDown={(event) => handleKeyDown(event, index)}
            >
              {item.icon != null ? (
                // Icon present: the badge pins to the icon's top-right (brief
                // §Colour/material). The slot is the positioned container; the
                // badge is absolute inside it, the icon stays aria-hidden.
                <span className="lq-tabs-icon-slot">
                  <span aria-hidden="true" className="lq-tabs-icon">
                    {item.icon}
                  </span>
                  {item.badge != null && <span className="lq-tabs-badge">{item.badge}</span>}
                </span>
              ) : (
                <span aria-hidden="true" className="lq-tabs-icon" />
              )}
              <TextLabel variant="caption" color="inherit" className="lq-tabs-label">
                {item.label}
              </TextLabel>
              {/* No-icon fallback: the badge trails the label inline (there is
                  no icon corner to pin to). */}
              {item.icon == null && item.badge != null && <span className="lq-tabs-badge">{item.badge}</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}
