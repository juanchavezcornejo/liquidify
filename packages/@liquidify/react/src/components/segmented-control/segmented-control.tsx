"use client"

/**
 * SegmentedControl — the single-select segmented control of the `\@liquidify/react`
 * package.
 *
 * The web analogue of SwiftUI `Picker(…).pickerStyle(.segmented)` /
 * `UISegmentedControl`, rendering Apple's Liquid Glass material via the CSS/SVG
 * glass engine (ADR-0009). The DOM root is a `<div role="radiogroup">` that *is*
 * the track and the `useGlass` surface — which follows the ambient `<Material>`
 * (material) and `<Backdrop>` (perf) like Button, with no `material` / `perf`
 * knob. Inside it sits the shared
 * {@link Thumb} indicator pill (a `material="clear"` GlassPrimitive wrapping a
 * white "coat" whose opacity is `calc(1 - --lq-lens-progress)`) and one
 * `role="radio"` segment per item.
 *
 * The signature behaviour is the liquid-lens indicator: the
 * {@link useLiquidLens} controller is bound to the **pill** (the only moving
 * element). On selection the resting white pill lifts off the track
 * and **blooms into a glassy magnifier** — the same magnification box, ratio,
 * and feel as the Toggle / Slider thumb (rest → lens per-axis bloom off
 * `--lq-lens-progress`, velocity-coupled stretch, the chromatic edge mid-flight)
 * — glides along the travel axis, then settles back to the resting pill on the
 * destination. The selection is read by indicator **position** (the glass pill)
 * + label colour, never colour alone — the pill position is the non-colour cue
 * (ADR-0019). Motion lifted verbatim from the
 * engine-v2 bench (LQ-514) and tokenised for production, tuned to the captured
 * reference (slight overshoot, no bounce).
 *
 * Unlike Toggle (which floods a saturated accent), the selected indicator is the
 * **neutral glass coat itself**, not a saturated accent (HIG). SegmentedControl has
 * **no `tint` axis at all** — there is no accent to recolour and no per-instance
 * focus-ring colour to choose; the ring is always the system accent
 * (`--lq-color-accent`). This is the deliberate divergence from Toggle / Slider,
 * which do carry a `tint` axis.
 *
 * @remarks
 * Spec: LQ-712. Geometry, colour, and motion are resolved entirely through
 * `var(--lq-*)` tokens via `data-*` attribute selectors in `styles.css`; no raw
 * units live in source (ADR-0003).
 *
 * @example
 * ```tsx
 * <SegmentedControl aria-label="View" defaultValue="week" onChange={setView}>
 *   <SegmentedControl.Item value="day">Day</SegmentedControl.Item>
 *   <SegmentedControl.Item value="week">Week</SegmentedControl.Item>
 *   <SegmentedControl.Item value="month">Month</SegmentedControl.Item>
 * </SegmentedControl>
 * ```
 */
import { LENS_PRESETS, useGlass, useLiquidLens } from "@liquidify/glass"
import {
  type AriaAttributes,
  Children,
  isValidElement,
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
import type { SizedControlProps } from "../../liquid-component-props"
import { edgeIndex as sharedEdgeIndex, indexOf as sharedIndexOf, stepIndex } from "../../shared/list-navigation"
import { type LabelProps, TextLabel } from "../../shared/text-label"
import { Thumb } from "../../shared/thumb"
import { Track } from "../../shared/track"
import type { Size } from "../../sizing"
import "../../styles.css"

export type { SizedControlProps } from "../../liquid-component-props"

/**
 * The size scale SegmentedControl implements (ADR-0018). SegmentedControl is the **exception**
 * that ships all five canonical sizes (owner change) —
 * `mini · small · regular · large · xlarge` — so its scale is the full
 * {@link Size} alias rather than a narrowing `Extract<…>`. The default is
 * `regular`. Across the five sizes only the control box scales; the label
 * font-size stays constant (see `styles.css` — `--lq-segmented-control-label-size` is
 * not keyed by `data-size`).
 */
export type SegmentedControlSize = Size

/**
 * Internal resolved segment model — one segment read off a
 * {@link SegmentedControlItem} child (its `label` is the child's `children`).
 * Not part of the public surface: consumers describe segments with
 * {@link SegmentedControl.Item} children, never a data array.
 */
interface Segment {
  readonly value: string
  readonly label: ReactNode
  readonly disabled?: boolean
}

/**
 * Props for {@link SegmentedControl.Item} — one segment of a
 * {@link SegmentedControl}, supplied as a child.
 *
 * `value` is the stable controlled key; `children` is the visible content (text
 * or an icon node); `disabled` greys the segment, makes it ignore taps, and skips
 * it during keyboard navigation.
 */
export interface SegmentedControlItemProps {
  /** Stable key — the controlled value committed when this segment is selected. */
  readonly value: string
  /** When `true`, the segment is greyed, ignores taps, and is keyboard-skipped. */
  readonly disabled?: boolean
  /** Visible segment content: text or an icon node. */
  readonly children: ReactNode
}

/**
 * One segment of a {@link SegmentedControl}, passed as a child via the compound
 * accessor `SegmentedControl.Item`.
 *
 * A typed marker — it renders **nothing** on its own. The parent
 * {@link SegmentedControl} reads each child's {@link SegmentedControlItemProps}
 * (via `Children.toArray`, filtering to `type === SegmentedControl.Item`) to build
 * the radio segments and drive the lens. This is the only way to describe
 * segments; there is no `items` data-array prop.
 *
 * @example
 * ```tsx
 * <SegmentedControl aria-label="View" defaultValue="week" onChange={setView}>
 *   <SegmentedControl.Item value="day">Day</SegmentedControl.Item>
 *   <SegmentedControl.Item value="week">Week</SegmentedControl.Item>
 *   <SegmentedControl.Item value="month">Month</SegmentedControl.Item>
 * </SegmentedControl>
 * ```
 */
const SegmentedControlItem = (_props: SegmentedControlItemProps): null => null
SegmentedControlItem.displayName = "SegmentedControl.Item"

/**
 * Props for the {@link SegmentedControl} component.
 *
 * Extends {@link SizedControlProps} — the sized-control base, which is tint-free
 * by construction (ADR-0023): SegmentedControl keeps the size axis (the full
 * {@link Size} scale) and inherits the surface (`className`), the forwarded
 * `ref`, and `asChild`, but exposes **no `tint`** (it extends the plain sized
 * base, not {@link TintableControlProps} — no `Omit` needed). The indicator is
 * always neutral glass per HIG, so there is no accent to recolour and the focus
 * ring is always the system accent. As a control it also exposes no `material` /
 * `perf` prop — the track follows the ambient `<Material>` / `<Backdrop>` like
 * Button; only the indicator pill is fixed to `clear`/`high`. SegmentedControl adds
 * the value-bearing string controlled triad (ADR-0015), the `items` model, and
 * whole-control `disabled`.
 *
 * @remarks
 * The control renders no group text of its own, so an accessible name **must**
 * be supplied via `aria-label` / `aria-labelledby`. `asChild` is inherited from
 * the base but unused (out of scope per spec) — the control is fixed internal
 * elements with engine-driven motion (ADR-0016).
 */
export interface SegmentedControlProps
  extends SizedControlProps,
    Pick<AriaAttributes, "aria-label" | "aria-labelledby"> {
  /**
   * The segments — 2..N {@link SegmentedControl.Item} children, rendered
   * equal-width. Children that are not `SegmentedControl.Item` are ignored.
   */
  readonly children: ReactNode

  /**
   * Per-instance typography override for the segment labels, forwarded to the
   * internal {@link Text} (ADR-0028). Token-backed axes only; the HIG default is
   * `variant="body"` with `color="inherit"`, so each label adopts the segment's
   * own selected/unselected colour (system-gray-1 unselected, primary selected).
   * Applies only to string/number segment labels — an `<Icon>` segment passes
   * through unwrapped.
   */
  readonly labelProps?: LabelProps

  /**
   * Controlled selected value. Passing this switches SegmentedControl to controlled
   * mode: the rendered selection always reflects this value and the consumer
   * owns it via {@link SegmentedControlProps.onChange}.
   */
  readonly value?: string

  /**
   * Uncontrolled seed for the internal selection (ignored once
   * {@link SegmentedControlProps.value} is supplied).
   *
   * @defaultValue the first child's `value`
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
   * Width distribution — the `NSSegmentedControl.Distribution` analogue.
   * `"fill"` (the default) makes the control **fill its container**
   * (`display: grid`); `"fit"` makes it **hug its content**
   * (`display: inline-grid`). Either way the segments stay equal-width; only
   * container-fill vs content-hug differs. Resolved via the `data-distribution`
   * attribute selector in `styles.css`.
   *
   * @defaultValue `"fill"`
   */
  readonly distribution?: "fill" | "fit"

  /**
   * Size of the control — the full canonical {@link SegmentedControlSize} scale
   * (`mini · small · regular · large · xlarge`). SegmentedControl is the exception that
   * ships all five sizes (owner change). Resolved to geometry via the `data-size`
   * attribute selector in `styles.css`; across the five sizes only the box
   * scales — the label font-size stays constant.
   *
   * @defaultValue `"regular"`
   */
  readonly size?: SegmentedControlSize
}

/** Deadzone (px) below which a pointer move is a tap, not a drag. */
const DRAG_DEADZONE = 4
/**
 * Deflate delay (ms) — the beat after the LAST discrete move before the magnifier
 * releases. Sized to bracket the soft travel spring (positionParams ≈ 280–340ms,
 * Slider's "let the glide finish" trick) so the bloom grows as the pill departs
 * and gently settles as it lands — a subtle start and end, not an instant snap.
 * Re-armed on every step, so a held arrow / rapid taps stay one continuous glide
 * and deflate only once the final travel has landed. (A finished drag releases on
 * pointerup instead, since the finger lift is the explicit end of the gesture.)
 */
const GLIDE_DEFLATE_MS = 300

// The pure index-navigation primitives (indexOf / stepIndex / edgeIndex) live
// in the leaf `shared/list-navigation` module (§6.5, §16.6) — SegmentedControl
// no longer hand-rolls a local copy. `Segment` is a structural superset of
// `NavItem` (`value` + optional `disabled`), so it flows in directly.
//
// SegmentedControl always needs a RENDER-safe index (it indexes into `items`
// and positions the lens), unlike `shared/collection`'s id-reconciliation
// which reports "no active item" as `undefined`. So both wrappers clamp
// `list-navigation`'s not-found sentinel (-1) to the first segment (0) at
// this call site, per `edgeIndex`'s own doc comment: the leaf module returns
// -1 and leaves the render-safe fallback to the caller that can see the rest
// of the resolution.
const indexOf = (items: readonly Segment[], value: string): number => {
  const i = sharedIndexOf(items, value)
  return i < 0 ? 0 : i
}

/** First / last selectable index in a direction (for Home / End), clamped to a valid segment. */
const edgeIndex = (items: readonly Segment[], dir: 1 | -1): number => {
  const i = sharedEdgeIndex(items, dir)
  return i < 0 ? 0 : i
}

/**
 * SegmentedControl — the glass single-select segmented control of `\@liquidify/react`.
 *
 * Renders a `<div role="radiogroup">` (the track) wrapping the shared
 * {@link Thumb} indicator pill and one `role="radio"` segment per item. The
 * track is the `bordered`-button glass recipe; the indicator is the same glass
 * Thumb as Toggle / Slider (white coat). The glide / velocity-stretch / settle motion is the engine
 * {@link useLiquidLens} controller bound to the pill; the pill geometry is pure
 * CSS off `--lq-lens-progress` / `--lq-lens-x` / `--lq-lens-stretch`, so there
 * is no JS layout animation. Controlled or uncontrolled per ADR-0015; the APG
 * radiogroup keyboard map (arrows move + select, Home / End, clamp, skip
 * disabled) with roving tabindex; `:focus-visible` ring.
 *
 * @param props - See {@link SegmentedControlProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR, biome).
 * - Styling tokens-only (ADR-0003). The lens custom properties are written by
 *   the engine; CSS consumes them.
 * - Glass surface via `useGlass()`; the indicator glass via the shared {@link Thumb}.
 *
 * @example
 * ```tsx
 * <SegmentedControl aria-label="Period" value={period} onChange={setPeriod}>
 *   {periods.map((p) => (
 *     <SegmentedControl.Item key={p.value} value={p.value}>{p.label}</SegmentedControl.Item>
 *   ))}
 * </SegmentedControl>
 * ```
 */
const SegmentedControlRoot = ({
  children,
  labelProps,
  value,
  defaultValue,
  onChange,
  disabled = false,
  size = "regular",
  distribution = "fill",
  className,
  ref: forwardedRef,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
}: SegmentedControlProps): ReactElement => {
  // Resolve the segments from the SegmentedControl.Item children: each marker
  // child renders nothing itself, so its props ARE the segment model. Filtering
  // by `type` drops whitespace / stray nodes and any non-Item child.
  const items: readonly Segment[] = Children.toArray(children)
    .filter(
      (child): child is ReactElement<SegmentedControlItemProps> =>
        isValidElement(child) && child.type === SegmentedControlItem,
    )
    .map((child) => ({
      value: child.props.value,
      label: child.props.children,
      disabled: child.props.disabled,
    }))

  const isControlled = value !== undefined
  const [internalValue, setInternalValue] = useState(() => defaultValue ?? items[0]?.value ?? "")
  const resolved = isControlled ? value : internalValue
  const selectedIndex = indexOf(items, resolved)
  // A per-instance name scopes the native radio group so two SegmentedControls on the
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
  // Keyboard glide is coalesced into one gesture (Slider's model): `bursting`
  // guards a single `grab` per arrow burst; `timer` debounces the `release`.
  const keyGlide = useRef<{ bursting: boolean; timer: number }>({ bursting: false, timer: 0 })
  // True between pointerdown and just-after pointerup so the trailing native
  // radio `change` (fired by the click) is ignored — the pointer handlers own
  // selection + the bloom for pointer gestures.
  const pointerActive = useRef(false)

  // The magnifier — the resting pill blooms into a glassy lens with the SAME
  // magnification feel as the Toggle / Slider thumb. The `progressParams` mirror
  // Toggle's bloom spring (stiffness 500 / damping 30 / mass 1) so the rest→lens
  // grow reads identical; the box ratio (rest → 48×40-from-34×24 lens) is carried
  // in CSS via the --lq-segmented-control-{rest,lens}-* tokens. The glide spring is
  // SOFTER than Toggle's thumb travel (stiffness 340 vs 420, damping 26 / mass 1 ≈
  // 300–360ms, slight overshoot, no bounce) so the wide pill glides rather than
  // darts. stretchMax 1.4 / stretchRef 900 make --lq-lens-stretch a 1→1.4
  // velocity SIGNAL (the pill is a full-segment-wide capsule, so the thumb's
  // one-axis WIDEN blew it into a wide oval overflowing its neighbours mid-glide);
  // the CSS reads that signal but shrinks BOTH axes below 1 (scaleX & scaleY) so
  // the pill contracts / pulls in while it glides and snaps back on landing,
  // never widening past its segment. travelBoostRef 520
  // floors the velocity-glass so even a pure-pointer drag reads as the open lens.
  // The bloom is gesture-driven (Slider's model): `grab` on press / first arrow,
  // `release` on pointerup / a keyboard-idle beat — not pinned for a fixed hold.
  // Bound to the pill — it is the only moving element.
  const lens = useLiquidLens(pillRef, { shape: "pill", ...LENS_PRESETS.segmented })

  // The track is the glass surface — like Button, it follows the ambient
  // `<Material default>` (material) and `<Backdrop type>` (perf) via `useGlass`;
  // SegmentedControl exposes no `material` / `perf` prop (the surface is the
  // component's own engine detail, not a consumer knob). The moving indicator
  // keeps its own fixed clear/high glass via <Thumb>.
  const {
    props: { className: glassClassName, ...glassAttrs },
  } = useGlass({ className })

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

  // Re-key on `selectedIndex`: seed immediately, then glide the indicator pill on
  // every later change so a parent-driven value repositions it instead of freezing
  // at the mount position (A2). `seeded` only chooses immediate-vs-animated; the
  // pointer handlers below still own the drag feel.
  useEffect(() => {
    if (lens === null) return
    lens.moveTo(selectedIndex * segWidth(), { immediate: !seeded.current })
    seeded.current = true
  }, [lens, selectedIndex, segWidth])

  // Resolve the segment index under a pointer x (clamped to a valid segment).
  const indexAtX = (clientX: number): number => {
    const rect = trackRef.current?.getBoundingClientRect()
    /* v8 ignore next -- rect is mocked non-zero under test and resolves post-mount in browsers */
    if (rect === undefined || rect.width === 0) return selectedIndex
    const i = Math.floor((clientX - rect.left) / (rect.width / items.length))
    return Math.max(0, Math.min(items.length - 1, i))
  }

  // Select an index: fire the value contract (uncontrolled state + onChange) ONLY
  // when the selection actually changes, then glide / track the pill there.
  // `follow` uses the stiff tracking spring (drag / rapid-key bursts); otherwise
  // the pill springs to the target. `px` overrides the target with a live
  // pointer x during a drag.
  const select = (index: number, opts?: { follow?: boolean; px?: number }): void => {
    const next = items[index]
    if (next === undefined || next.disabled) return
    if (next.value !== resolved) {
      if (!isControlled) setInternalValue(next.value)
      onChange?.(next.value)
    }
    lens?.moveTo(opts?.px ?? index * segWidth(), opts?.follow ? { follow: true } : undefined)
  }

  // Deflate the magnifier a beat after the LAST move so the bloom brackets the
  // whole soft glide. Re-armed on every step, so a keyboard burst / rapid taps
  // stay one continuous bloom and only deflate once the final glide has landed.
  const scheduleDeflate = (): void => {
    window.clearTimeout(keyGlide.current.timer)
    keyGlide.current.timer = window.setTimeout(() => {
      keyGlide.current.bursting = false
      lens?.release()
    }, GLIDE_DEFLATE_MS)
  }

  // Keyboard / AT select — bloom on the first step of a burst, glide each step
  // with the SOFT travel spring (NOT the stiff pointer-follow spring, which reads
  // as an instant snap), and deflate a beat after the burst goes idle.
  const selectFromKey = (index: number): void => {
    if (!keyGlide.current.bursting) {
      keyGlide.current.bursting = true
      lens?.grab() // bloom on the first arrow of the burst
    }
    select(index) // soft positionParams glide — gentle ease in / out
    scheduleDeflate()
  }

  // Cancel a pending glide deflate on unmount so the timer never fires
  // `release()` on a torn-down lens.
  useEffect(() => () => window.clearTimeout(keyGlide.current.timer), [])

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
      data-count={items.length}
      data-distribution={distribution}
      className={["lq-segmented-control", glassClassName].filter(Boolean).join(" ")}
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
        selectFromKey(next)
        // Roving focus follows the selection (APG radiogroup): focus the newly
        // selected segment's input so the next arrow key continues from it.
        const inputs = e.currentTarget.querySelectorAll<HTMLInputElement>(".lq-segmented-control-input")
        inputs[next]?.focus()
      }}
      onPointerDown={(e: PointerEvent<HTMLDivElement>) => {
        if (disabled) return
        const idx = indexAtX(e.clientX)
        if (items[idx]?.disabled) return // pressing a disabled segment: ignore
        window.clearTimeout(keyGlide.current.timer) // cancel any pending deflate
        keyGlide.current.bursting = true
        pointerActive.current = true
        // iOS semantics (spec §Interaction): a drag begins only when the press
        // lands on the ACTIVE pill — a press on a non-active segment is a
        // tap-select, not a drag. So capture the pointer and arm the gesture
        // only for the active pill; a non-active press just tap-selects below.
        if (idx === selectedIndex) {
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { active: true, moved: false, startX: e.clientX, x: idx * segWidth() }
        }
        lens?.grab() // bloom on press
        select(idx) // soft-glide to the pressed segment
      }}
      onPointerMove={(e: PointerEvent<HTMLDivElement>) => {
        const d = drag.current
        if (!d.active) return
        if (!d.moved && Math.abs(e.clientX - d.startX) < DRAG_DEADZONE) return
        d.moved = true
        setDragging(true)
        d.x = indicatorX(e.clientX)
        select(Math.round(d.x / segWidth()), { follow: true, px: d.x }) // pill tracks the finger 1:1
      }}
      onPointerUp={() => {
        const d = drag.current
        if (!d.active && !pointerActive.current) return // stray up with no press
        if (d.active) {
          d.active = false
          setDragging(false)
          if (d.moved) {
            // If the release lands on a disabled / out-of-range segment, snap the
            // pill back to the current selection instead of stranding it there (A8).
            const target = Math.round(d.x / segWidth())
            if (items[target] === undefined || items[target].disabled) {
              lens?.moveTo(selectedIndex * segWidth())
            } else {
              select(target) // soft snap to the segment centre
            }
            keyGlide.current.bursting = false
            lens?.release() // finger lifted → deflate now
          } else {
            select(indexAtX(d.startX)) // tap on the active pill: settle on it
            scheduleDeflate() // bloom brackets the glide, then a gentle settle
          }
        } else {
          // Tap on a non-active segment: no drag was armed; deflate the press bloom.
          scheduleDeflate()
        }
        // Let the trailing native `change` (the click) see pointerActive=true so it
        // is ignored, then clear the flag on the next macrotask.
        window.setTimeout(() => {
          pointerActive.current = false
        }, 0)
      }}
      onPointerCancel={() => {
        drag.current.active = false
        setDragging(false)
        pointerActive.current = false
        keyGlide.current.bursting = false
        window.clearTimeout(keyGlide.current.timer)
        lens?.release()
      }}
    >
      <Track className="lq-segmented-control-indicator-track">
        <Thumb ref={pillRef} className="lq-segmented-control-indicator" coatClassName="lq-toggle-coat" />
      </Track>
      {items.map((item, i) => (
        // Each segment is a real <input type="radio"> (native semantics +
        // keyboard) visually hidden behind its <label>; the label carries the
        // glass styling and the focus ring (via :has(:focus-visible)). Roving
        // tabindex: only the selected, enabled input is tab-stoppable.
        <label key={item.value} className="lq-segmented-control-label" data-selected={i === selectedIndex || undefined}>
          <input
            type="radio"
            name={groupName}
            value={item.value}
            checked={i === selectedIndex}
            disabled={disabled || item.disabled}
            aria-checked={i === selectedIndex}
            aria-disabled={item.disabled || undefined}
            tabIndex={disabled || item.disabled || i !== selectedIndex ? -1 : 0}
            className="lq-segmented-control-input"
            onChange={() => {
              // Pointer gestures are handled by the pointer handlers (which set
              // pointerActive); this fires only for non-pointer selection
              // (keyboard space / assistive tech), which blooms via the key path.
              if (pointerActive.current) return
              selectFromKey(i)
            }}
          />
          <TextLabel variant="body" color="inherit" {...labelProps}>
            {item.label}
          </TextLabel>
        </label>
      ))}
    </div>
  )
}
SegmentedControlRoot.displayName = "SegmentedControl"

/**
 * SegmentedControl — the glass single-select segmented control of
 * `\@liquidify/react`, exposed as a compound component: the callable root plus the
 * {@link SegmentedControl.Item} segment accessor. Segments are described as
 * `SegmentedControl.Item` children (there is no `items` data-array prop).
 *
 * @example
 * ```tsx
 * <SegmentedControl aria-label="View" defaultValue="week" onChange={setView}>
 *   <SegmentedControl.Item value="day">Day</SegmentedControl.Item>
 *   <SegmentedControl.Item value="week">Week</SegmentedControl.Item>
 *   <SegmentedControl.Item value="month">Month</SegmentedControl.Item>
 * </SegmentedControl>
 * ```
 */
export const SegmentedControl = Object.assign(SegmentedControlRoot, {
  Item: SegmentedControlItem,
})
