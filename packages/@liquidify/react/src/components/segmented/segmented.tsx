"use client"

/**
 * Segmented — the single-select segmented control of the `\@liquidify/react`
 * package.
 *
 * The web analogue of SwiftUI `Picker(…).pickerStyle(.segmented)` /
 * `UISegmentedControl`, rendering Apple's Liquid Glass material via the CSS/SVG
 * glass engine (ADR-0009). The DOM root is a `<div role="radiogroup">` that *is*
 * the track and the `useGlass` surface (`material="clear"`, so the glass pill
 * reads through). Inside it sit a single `GlassPrimitive material="clear"`
 * indicator pill (wrapping an opaque "coat" whose opacity is
 * `calc(1 - --lq-lens-progress)`) and one `role="radio"` segment per item.
 *
 * The signature behaviour is the liquid-lens indicator: the
 * {@link useLiquidLens} controller is bound to the **pill** (the only moving
 * element). On selection the opaque pill lifts off the track into a translucent,
 * velocity-stretched glass form that elongates along the travel axis at peak
 * slide speed (~1.8×), then settles opaque on the destination — the selection is
 * read by indicator **position** + label **weight** (600 vs 400), never colour
 * alone (ADR-0019). Motion lifted verbatim from the engine-v2 bench (LQ-514) and
 * tokenised for production, tuned to the captured reference (slight overshoot,
 * no bounce).
 *
 * Unlike Toggle (which floods a saturated accent), the selected indicator is the
 * **neutral glass coat itself**, not a saturated accent (HIG). Like Slider,
 * Segmented keeps the {@link LiquidComponentProps} default `tint="accent"`
 * (= systemBlue); the `tint` axis recolours only the focus ring.
 *
 * @remarks
 * Spec: LQ-712. Geometry, colour, and motion are resolved entirely through
 * `var(--lq-*)` tokens via `data-*` attribute selectors in `styles.css`; no raw
 * units live in source (ADR-0003).
 *
 * @example
 * ```tsx
 * <Segmented
 *   aria-label="View"
 *   items={[
 *     { value: "day", label: "Day" },
 *     { value: "week", label: "Week" },
 *     { value: "month", label: "Month" },
 *   ]}
 *   defaultValue="week"
 *   onChange={setView}
 * />
 * ```
 */
import { GlassPrimitive, useGlass, useLiquidLens } from "@liquidify/glass"
import {
  type AriaAttributes,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react"
import type { LiquidComponentProps, LiquidTint } from "../../liquid-component-props"
import type { Size } from "../../sizing"
import "../../styles.css"

export type { GlassMaterial, GlassPerf } from "@liquidify/glass"
export type { LiquidComponentProps, LiquidTint } from "../../liquid-component-props"

/**
 * The subset of the canonical size scale Segmented implements (ADR-0018):
 * `small` (compact, for toolbars / dense list rows) and `regular` (the iOS
 * standard control, the default). `mini` / `large` / `xlarge` are intentionally
 * excluded — Apple ships essentially one segmented size.
 */
export type SegmentedSize = Extract<Size, "small" | "regular">

/**
 * One segment in the {@link Segmented} value-select model.
 *
 * `value` is the stable controlled key; `label` is the visible content (text or
 * an icon node); `disabled` greys the segment, makes it ignore taps, and skips
 * it during keyboard navigation.
 */
export interface SegmentedItem {
  /** Stable key — the controlled value committed when this segment is selected. */
  readonly value: string
  /** Visible segment content: text or an icon node. */
  readonly label: ReactNode
  /** When `true`, the segment is greyed, ignores taps, and is keyboard-skipped. */
  readonly disabled?: boolean
}

/**
 * Props for the {@link Segmented} component.
 *
 * Extends {@link LiquidComponentProps} — the shared glass-control base — so the
 * surface (`className`), the forwarded `ref`, the system-accent `tint`, and the
 * engine chain (`material` / `perf`) are common to every control. Segmented adds
 * the value-bearing string controlled triad (ADR-0015), the `items` model,
 * whole-control `disabled`, and narrows `size` to the two segmented sizes.
 *
 * @remarks
 * The control renders no group text of its own, so an accessible name **must**
 * be supplied via `aria-label` / `aria-labelledby`. `asChild` is omitted (out of
 * scope per spec) — the control is fixed internal elements with engine-driven
 * motion (ADR-0016).
 */
export interface SegmentedProps extends LiquidComponentProps, Pick<AriaAttributes, "aria-label" | "aria-labelledby"> {
  /** The segments, 2..N, rendered equal-width. */
  readonly items: readonly SegmentedItem[]

  /**
   * Controlled selected value. Passing this switches Segmented to controlled
   * mode: the rendered selection always reflects this value and the consumer
   * owns it via {@link SegmentedProps.onChange}.
   */
  readonly value?: string

  /**
   * Uncontrolled seed for the internal selection (ignored once
   * {@link SegmentedProps.value} is supplied).
   *
   * @defaultValue `items[0].value`
   */
  readonly defaultValue?: string

  /**
   * Fires with the next selected item's `value` whenever the selection moves —
   * pointer tap, drag-release, or a keyboard arrow / Home / End. Always called,
   * in both controlled and uncontrolled modes.
   */
  readonly onChange?: (next: string) => void

  /**
   * When `true`, the whole control is dimmed, removed from the tab order
   * (every segment `tabIndex={-1}`), and all interaction is suppressed. Since
   * the root is a `<div role="radiogroup">` (no native `disabled`), this sets
   * `aria-disabled` plus a `data-disabled` styling hook.
   */
  readonly disabled?: boolean

  /**
   * Size of the control — the `small · regular` subset of the canonical
   * {@link LiquidComponentProps.size | size scale}. Resolved to geometry via the
   * `data-size` attribute selector in `styles.css`.
   *
   * @defaultValue `"regular"`
   */
  readonly size?: SegmentedSize

  /**
   * System-accent of the focus ring (the SwiftUI `.tint(_:)` analogue), applied
   * via the `data-tint` attribute selector in CSS. Keeps the
   * {@link LiquidComponentProps} default of `"accent"` (systemBlue); the
   * indicator pill stays neutral glass even when `tint` is set (HIG).
   *
   * @defaultValue `"accent"`
   */
  readonly tint?: LiquidTint
}

/** Deadzone (px) below which a pointer move is a tap, not a drag. */
const DRAG_DEADZONE = 4
/** Delay (ms) between the press inflate and the glide — the slider grow→slide feel. */
const SELECT_GLIDE_DELAY_MS = 90

/** Resolve the selected index for a value, clamped to a valid segment. */
const indexOf = (items: readonly SegmentedItem[], value: string): number => {
  const i = items.findIndex((it) => it.value === value)
  return i < 0 ? 0 : i
}

/**
 * Step from `from` toward `dir` (±1), skipping disabled segments, clamping at
 * the ends. Returns the next selectable index, or `from` when none lies ahead.
 */
const stepIndex = (items: readonly SegmentedItem[], from: number, dir: 1 | -1): number => {
  let i = from + dir
  while (i >= 0 && i < items.length) {
    if (!items[i]?.disabled) return i
    i += dir
  }
  return from
}

/** First / last selectable index in a direction (for Home / End). */
const edgeIndex = (items: readonly SegmentedItem[], dir: 1 | -1): number => {
  const start = dir === 1 ? 0 : items.length - 1
  for (let i = start; i >= 0 && i < items.length; i += dir) {
    if (!items[i]?.disabled) return i
  }
  return indexOf(items, items[0]?.value ?? "")
}

/**
 * Segmented — the glass single-select segmented control of `\@liquidify/react`.
 *
 * Renders a `<div role="radiogroup">` (the track) wrapping a single
 * `GlassPrimitive material="clear"` indicator pill and one `role="radio"`
 * segment per item. The glide / velocity-stretch / settle motion is the engine
 * {@link useLiquidLens} controller bound to the pill; the pill geometry is pure
 * CSS off `--lq-lens-progress` / `--lq-lens-x` / `--lq-lens-stretch`, so there
 * is no JS layout animation. Controlled or uncontrolled per ADR-0015; the APG
 * radiogroup keyboard map (arrows move + select, Home / End, clamp, skip
 * disabled) with roving tabindex; `:focus-visible` ring.
 *
 * @param props - See {@link SegmentedProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR, biome).
 * - Styling tokens-only (ADR-0003). The lens custom properties are written by
 *   the engine; CSS consumes them.
 * - Glass surface via `useGlass()`; the indicator glass via `GlassPrimitive`.
 *
 * @example
 * ```tsx
 * <Segmented aria-label="Period" items={periods} value={period} onChange={setPeriod} />
 * ```
 */
export const Segmented = ({
  items,
  value,
  defaultValue,
  onChange,
  disabled = false,
  size = "regular",
  tint = "accent",
  className,
  perf = "high",
  ref: forwardedRef,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
}: SegmentedProps): ReactElement => {
  const isControlled = value !== undefined
  const [internalValue, setInternalValue] = useState(() => defaultValue ?? items[0]?.value ?? "")
  const resolved = isControlled ? value : internalValue
  const selectedIndex = indexOf(items, resolved)
  // A per-instance name scopes the native radio group so two Segmenteds on the
  // same page never share a selection.
  const groupName = useId()

  const trackRef = useRef<HTMLDivElement>(null)
  const pillRef = useRef<HTMLDivElement>(null)
  const seeded = useRef(false)
  const [dragging, setDragging] = useState(false)
  // A drag spans multiple events; refs (not state) so updates do not re-render
  // mid-gesture. `moved` distinguishes a tap from a drag; `x` carries the live
  // indicator-left px (the lens channel).
  const drag = useRef({ active: false, moved: false, startX: 0, x: 0 })

  // switch.mov: the indicator stretches toward the next segment at peak slide
  // speed. Tuned to the captured reference — stretchMax 1.8 (the lab default
  // 1.45 read too tame for the ~1.8–1.95× elongation in the frames), a glide
  // spring at stiffness 260 / damping 26 / mass 1 (≈450–500ms, slight overshoot,
  // no bounce), and stretchRef 1400 so the elongation saturates earlier than the
  // engine default. Bound to the pill — it is the only moving element.
  const lens = useLiquidLens(pillRef, {
    shape: "pill",
    stretchMax: 1.8,
    stretchRef: 1400,
    positionParams: { stiffness: 260, damping: 26, mass: 1 },
  })

  // The track is the glass surface (clear material so the glass pill reads
  // through it); `material` is fixed to "clear" rather than inherited.
  const {
    props: { className: glassClassName, ...glassAttrs },
  } = useGlass({ className, material: "clear", perf })

  const setRef = (node: HTMLDivElement | null): void => {
    trackRef.current = node
    if (typeof forwardedRef === "function") forwardedRef(node)
    else if (forwardedRef !== null && forwardedRef !== undefined) {
      ;(forwardedRef as { current: HTMLElement | null }).current = node
    }
  }

  // One segment's width off the live track box — so geometry follows
  // [data-size] / container width without re-encoding px in JS. Falls back to a
  // unit width when the rect is unmeasurable (jsdom 0×0) so the lens still
  // receives a finite value under test.
  const segWidth = useCallback((): number => {
    const rect = trackRef.current?.getBoundingClientRect()
    /* v8 ignore next -- jsdom getBoundingClientRect is mocked non-zero in the unit suite, so the 0-width fallback is the unreachable browser-only guard; real browsers always measure a non-zero track post-mount */
    if (rect === undefined || rect.width === 0 || items.length === 0) return 1
    return rect.width / items.length
  }, [items.length])

  // The indicator-left px for a pointer x: clamp to [0, (N-1)*segW] so the pill
  // never leaves the rail; the lens reads this as `translateX(--lq-lens-x)`.
  const indicatorX = (clientX: number): number => {
    const rect = trackRef.current?.getBoundingClientRect()
    const w = segWidth()
    /* v8 ignore next -- the rect resolves post-mount in browsers and is mocked non-zero under test; the undefined guard is unreachable in both */
    if (rect === undefined) return drag.current.x
    return Math.max(0, Math.min((items.length - 1) * w, clientX - rect.left - w / 2))
  }

  // Seed the lens position once the controller exists; later moves are animated
  // by the handlers below.
  useEffect(() => {
    if (lens === null || seeded.current) return
    seeded.current = true
    lens.moveTo(selectedIndex * segWidth(), { immediate: true })
  }, [lens, selectedIndex, segWidth])

  // Commit a value (uncontrolled state + onChange) and glide the pill to it.
  const commit = (index: number): void => {
    const next = items[index]
    if (next === undefined || next.disabled) return
    if (!isControlled) setInternalValue(next.value)
    onChange?.(next.value)
    lens?.grab() // inflate in place (switch.mov f123-f127)…
    window.setTimeout(() => {
      lens?.moveTo(index * segWidth()) // …then glide + velocity-stretch to the target
      lens?.release()
    }, SELECT_GLIDE_DELAY_MS)
  }

  return (
    <div
      {...glassAttrs}
      ref={setRef}
      role="radiogroup"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      aria-disabled={disabled || undefined}
      data-state={dragging ? "dragging" : "idle"}
      data-disabled={disabled || undefined}
      data-size={size}
      data-tint={tint}
      data-count={items.length}
      className={["lq-segmented", glassClassName].filter(Boolean).join(" ")}
      onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
        if (disabled) return
        let next: number | null = null
        switch (e.key) {
          case "ArrowRight":
          case "ArrowDown":
            next = stepIndex(items, selectedIndex, 1)
            break
          case "ArrowLeft":
          case "ArrowUp":
            next = stepIndex(items, selectedIndex, -1)
            break
          case "Home":
            next = edgeIndex(items, 1)
            break
          case "End":
            next = edgeIndex(items, -1)
            break
          default:
            return
        }
        e.preventDefault()
        if (next === selectedIndex) return // clamp: no move at the ends / past disabled
        commit(next)
        // Roving focus follows the selection (APG radiogroup): focus the newly
        // selected segment's input so the next arrow key continues from it.
        const inputs = e.currentTarget.querySelectorAll<HTMLInputElement>(".lq-segmented-input")
        inputs[next]?.focus()
      }}
      onPointerDown={(e: PointerEvent<HTMLDivElement>) => {
        if (disabled) return
        // Drag starts only from the active segment (iOS semantics); a press
        // elsewhere is a tap-select handled by the segment onClick below.
        const x = indicatorX(e.clientX)
        if (Math.abs(x - selectedIndex * segWidth()) > segWidth() / 2) return
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current = { active: true, moved: false, startX: e.clientX, x: selectedIndex * segWidth() }
        lens?.grab() // press = inflate in place
      }}
      onPointerMove={(e: PointerEvent<HTMLDivElement>) => {
        const d = drag.current
        if (!d.active) return
        if (!d.moved && Math.abs(e.clientX - d.startX) < DRAG_DEADZONE) return
        d.moved = true
        setDragging(true)
        d.x = indicatorX(e.clientX)
        lens?.moveTo(d.x, { follow: true }) // indicator follows the pointer, smoothed
      }}
      onPointerUp={() => {
        const d = drag.current
        if (!d.active) return
        d.active = false
        setDragging(false)
        if (d.moved) commit(Math.round(d.x / segWidth()))
        else lens?.release() // tap on the active segment: deflate in place
      }}
      onPointerCancel={() => {
        drag.current.active = false
        setDragging(false)
        lens?.release()
      }}
    >
      <GlassPrimitive
        ref={pillRef}
        as="span"
        material="clear"
        perf="high"
        shape="pill"
        className="lq-segmented-indicator"
        aria-hidden="true"
      >
        <span aria-hidden="true" className="lq-segmented-coat" />
      </GlassPrimitive>
      {items.map((item, i) => (
        // Each segment is a real <input type="radio"> (native semantics +
        // keyboard) visually hidden behind its <label>; the label carries the
        // glass styling and the focus ring (via :has(:focus-visible)). Roving
        // tabindex: only the selected, enabled input is tab-stoppable.
        <label key={item.value} className="lq-segmented-label" data-selected={i === selectedIndex || undefined}>
          <input
            type="radio"
            name={groupName}
            value={item.value}
            checked={i === selectedIndex}
            disabled={disabled || item.disabled}
            aria-checked={i === selectedIndex}
            aria-disabled={item.disabled || undefined}
            tabIndex={disabled || item.disabled || i !== selectedIndex ? -1 : 0}
            className="lq-segmented-input"
            onChange={() => commit(i)}
          />
          {item.label}
        </label>
      ))}
    </div>
  )
}
