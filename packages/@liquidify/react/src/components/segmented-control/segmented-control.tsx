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
import { resolveActiveId } from "../../shared/collection/collection"
import { isRtl } from "../../shared/direction"
import { edgeIndex as sharedEdgeIndex, indexOf as sharedIndexOf, stepIndex } from "../../shared/list-navigation"
import { observeSegmentPointer, useSegmentedControlFormReset } from "../../shared/segmented-control-interaction"
import { resolveSegments, SegmentedControlItem } from "../../shared/segmented-control-items"

export type { SegmentedControlItemProps } from "../../shared/segmented-control-items"

import { useForwardedRef } from "../../shared/merge-refs"
import { type LabelProps, TextLabel } from "../../shared/text-label"
import { Thumb } from "../../shared/thumb"
import { Track } from "../../shared/track"
import { useControllableState } from "../../shared/use-controllable-state"
import type { Size } from "../../sizing"

export type { SizedControlProps } from "../../liquid-component-props"

/**
 * The size scale SegmentedControl implements (ADR-0018). SegmentedControl ships
 * all five canonical sizes — `mini · small · regular · large · xlarge` — declared
 * as an explicit **own** `Extract` over the shared {@link Size} union rather than
 * a bare `Size` alias (charter `docs/api-conventions.md` §7 rules 3–4: no
 * cross-aliasing, so sizable-ness stays readable from the type graph). The
 * resolved union is byte-identical to the full `Size` scale (all five members) —
 * the `Extract` is a cosmetic type-source change so the scale can evolve without
 * aliasing bare `Size`. The default is `regular`. Across the five sizes only the
 * control box scales; the label font-size stays constant (see `styles.css` —
 * `--lq-segmented-control-label-size` is not keyed by `data-size`).
 */
export type SegmentedControlSize = Extract<Size, "mini" | "small" | "regular" | "large" | "xlarge">

/**
 * Props for the {@link SegmentedControl} component.
 *
 * Extends {@link SizedControlProps}`<HTMLDivElement>` — the sized-control base,
 * which is tint-free by construction (ADR-0023): SegmentedControl keeps the size
 * axis (the five-member {@link SegmentedControlSize} scale) and inherits the
 * surface (`className`) and the forwarded `ref` (narrowed to the
 * `role="radiogroup"` `<div>`, charter §4 rule 1), but exposes **no `tint`** (it
 * extends the plain sized base, not {@link TintableControlProps} — no `Omit`
 * needed). The indicator is always neutral glass per HIG, so there is no accent
 * to recolour and the focus ring is always the system accent. As a control it
 * also exposes no `material` / `perf` prop — the track follows the ambient
 * `<Material>` / `<Backdrop>` like Button; only the indicator pill is fixed to
 * `clear`/`high`. SegmentedControl adds the value-bearing string controlled triad
 * (ADR-0015, via the shared {@link useControllableState}), the `items` model, and
 * whole-control `disabled`.
 *
 * @remarks
 * The control renders no group text of its own, so an accessible name **must**
 * be supplied via `aria-label` / `aria-labelledby`. `asChild` is **not**
 * inherited — it lives on the opt-in `SlottableProps` mixin, which SegmentedControl
 * does not mix in, so `asChild=` is a type error (out of scope per spec — the
 * control is fixed internal elements with engine-driven motion, ADR-0016).
 */
export interface SegmentedControlProps
  extends SizedControlProps<HTMLDivElement>,
    Pick<AriaAttributes, "aria-label" | "aria-labelledby"> {
  /**
   * The segments — 2..N {@link SegmentedControl.Item} children, rendered
   * equal-width (children role: `items`). Only `SegmentedControl.Item` children
   * are read; any non-`Item` node (a `Fragment`, a wrapper, stray text) is a
   * **dev-mode `console.error`** and is filtered in production. Each `Item`'s
   * `value` is the collection identity (resolved through `shared/collection`) —
   * duplicate `value`s are a dev-mode error (first wins in production); duplicate
   * visible **labels** are always supported.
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
   * owns it via {@link SegmentedControlProps.onChange}. A `value` that matches no
   * `.Item` resolves to **no selection** (no segment `aria-checked`, the pill
   * hidden at index 0, roving `tabIndex` on the first enabled segment) — it never
   * silently selects index 0. Switching between controlled and uncontrolled after
   * mount is a dev-mode `console.error`.
   */
  readonly value?: string

  /**
   * Uncontrolled seed for the internal selection (read once at mount; ignored
   * once {@link SegmentedControlProps.value} is supplied). A native form reset
   * silently restores this mount-time seed; controlled owners keep their value.
   * A cancelled reset changes nothing. A seed that matches no
   * `.Item` resolves to no selection, like a missing controlled `value`.
   *
   * @defaultValue the first child's `value`
   */
  readonly defaultValue?: string

  /**
   * Fires with the next selected item's `value` whenever the selection moves —
   * pointer tap, drag-release, or a keyboard arrow / Home / End. Runs through the
   * shared {@link useControllableState} triad, so it fires **at most once per
   * accepted change** in both controlled and uncontrolled modes: a no-op
   * re-selection, a disabled interaction, and a parent-driven controlled `value`
   * change all emit nothing.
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

// The `shared/list-navigation` primitives (indexOf / stepIndex / edgeIndex) are
// used directly — their `-1` not-found sentinel is no longer clamped to the
// first segment; `-1` means "no selection" (§8), with a separate render-safe
// `lensIndex` for the pill geometry. `Segment` is both a `NavItem` and a
// `CollectionItem`, so it flows into both leaf modules.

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
const SegmentedControlRoot = /* @__PURE__ */ (() => {
  // biome-ignore lint/correctness/noComponentHookFactories: Module-level pure IIFE runs once at import; component identity stays stable across renders.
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
    // Read the segments off the SegmentedControl.Item children (each marker's props
    // ARE its segment). Only `.Item` children count; any other node is a dev-mode
    // error (charter §8 `items` role) and is filtered in production.
    const items = resolveSegments(children)

    // The value triad through the shared machine (§6.1 / §8): single-fire onChange,
    // no-op / disabled suppression, no stale closures, and a dev mode-switch warning.
    const [rawValue, setValue, resetToDefault] = useControllableState<string>({
      value,
      defaultValue: defaultValue ?? items[0]?.value ?? "",
      onChange,
      componentName: "SegmentedControl",
      propName: "value",
    })

    // Reconcile against the live collection (§8): a value matching no segment (a
    // missing controlled value, a bogus seed, a removed item) resolves to
    // `undefined` — NO selection, never a silent index-0 fallback; a value on a
    // disabled segment resolves to the nearest enabled one.
    const activeValue = resolveActiveId(items, rawValue)
    const selectedIndex = activeValue === undefined ? -1 : sharedIndexOf(items, activeValue)
    // With no selection, the first enabled segment gets `tabIndex={0}` for keyboard
    // entry (§8; -1 = none). `lensIndex` keeps the hidden pill geometry finite.
    const firstEnabledIndex = sharedEdgeIndex(items, 1)
    const tabStopIndex = selectedIndex >= 0 ? selectedIndex : firstEnabledIndex
    const lensIndex = Math.max(0, selectedIndex)
    // Per-instance name so two SegmentedControls never share a native selection.
    const groupName = useId()

    const [trackRef, setRef] = useForwardedRef<HTMLDivElement>(forwardedRef)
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

    const gesturePointer = useRef<number | null>(null)
    const cancelledPointers = useRef(new Set<number>())
    const requestedValue = useRef<string | undefined>(undefined)
    const latestIndex = useRef(lensIndex)
    latestIndex.current = lensIndex
    const settleTimer = useRef(0)
    const removePointerListeners = useRef<(() => void) | undefined>(undefined)

    // The pill reuses Toggle's bloom spring with a softer glide. Gesture
    // grab/release brackets its bloom, as in Slider; it is not pinned to a timer.
    // CSS tokens own rest/lens dimensions and turn the preset's velocity stretch
    // into contraction. The travel boost keeps pure-pointer dragging glassy.
    // Only the indicator moves; the track remains a stationary glass surface.
    const lens = useLiquidLens(pillRef, { shape: "pill", ...LENS_PRESETS.segmented })

    // The track is the glass surface — like Button, it follows the ambient
    // `<Material default>` (material) and `<Backdrop type>` (perf) via `useGlass`;
    // SegmentedControl exposes no `material` / `perf` prop (the surface is the
    // component's own engine detail, not a consumer knob). The moving indicator
    // keeps its own fixed clear/high glass via <Thumb>.
    const {
      props: { className: glassClassName, ...glassAttrs },
    } = useGlass({ className })

    // One segment's width off the live track box — so geometry follows
    // [data-size] / container width without re-encoding px in JS. Falls back to a
    // unit width when the rect is unmeasurable (jsdom 0×0) so the lens still
    // receives a finite value under test.
    const segWidth = useCallback((): number => {
      const rect = trackRef.current?.getBoundingClientRect()
      /* v8 ignore next -- jsdom getBoundingClientRect is mocked non-zero in the unit suite, so the 0-width fallback is the unreachable browser-only guard; real browsers always measure a non-zero track post-mount */
      if (rect === undefined || rect.width === 0 || items.length === 0) return 1
      return rect.width / items.length
    }, [items.length, trackRef])

    // Logical item order stays stable; only physical horizontal geometry mirrors.
    const physicalIndex = useCallback(
      (index: number): number => (isRtl(trackRef.current) ? items.length - 1 - index : index),
      [items.length, trackRef],
    )

    // The indicator-left px for a pointer x: clamp to [0, (N-1)*segW] so the pill
    // never leaves the rail; the lens reads this as `translateX(--lq-lens-x)`.
    const indicatorX = (clientX: number): number => {
      const rect = trackRef.current?.getBoundingClientRect()
      const w = segWidth()
      /* v8 ignore next -- the rect resolves post-mount in browsers and is mocked non-zero under test; the undefined guard is unreachable in both */
      if (rect === undefined) return drag.current.x
      return Math.max(0, Math.min((items.length - 1) * w, clientX - rect.left - w / 2))
    }

    // Selection changes retain the existing glide. Layout/direction changes only
    // retarget the resting indicator; they never request a new application value.
    useEffect(() => {
      if (lens === null || lensIndex < 0) return
      const place = (immediate: boolean): void => {
        if (pointerActive.current) return
        lens.moveTo(physicalIndex(lensIndex) * segWidth(), { immediate })
      }
      place(!seeded.current)
      seeded.current = true
      const target = trackRef.current
      let previousWidth = target?.getBoundingClientRect().width
      let previousDirection = isRtl(target)
      const retargetLayout = (): void => {
        const width = target?.getBoundingClientRect().width
        const direction = isRtl(target)
        if (width === previousWidth && direction === previousDirection) return
        previousWidth = width
        previousDirection = direction
        place(true)
      }
      const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(retargetLayout)
      if (target !== null) resize?.observe(target)
      const direction = new MutationObserver(retargetLayout)
      direction.observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ["dir"] })
      return () => {
        resize?.disconnect()
        direction.disconnect()
      }
    }, [lens, lensIndex, segWidth, physicalIndex, trackRef])

    // Resolve the segment index under a pointer x (clamped to a valid segment).
    const indexAtX = (clientX: number): number => {
      const rect = trackRef.current?.getBoundingClientRect()
      /* v8 ignore next -- rect is mocked non-zero under test and resolves post-mount in browsers */
      if (rect === undefined || rect.width === 0) return lensIndex
      const i = Math.floor((clientX - rect.left) / (rect.width / items.length))
      return physicalIndex(Math.max(0, Math.min(items.length - 1, i)))
    }

    const settle = useCallback((): void => {
      const index = latestIndex.current
      if (index >= 0) lens?.moveTo(physicalIndex(index) * segWidth())
    }, [lens, physicalIndex, segWidth])
    const cancelPointer = useCallback((): void => {
      const id = gesturePointer.current
      if (id !== null) cancelledPointers.current.add(id)
      gesturePointer.current = null
      removePointerListeners.current?.()
      window.clearTimeout(settleTimer.current)
      const target = trackRef.current
      if (id !== null && target?.hasPointerCapture?.(id)) target.releasePointerCapture(id)
      drag.current.active = false
      pointerActive.current = false
      setDragging(false)
      keyGlide.current.bursting = false
      window.clearTimeout(keyGlide.current.timer)
      lens?.release()
      settle()
    }, [lens, settle, trackRef])
    useEffect(() => {
      if (disabled) cancelPointer()
    }, [disabled, cancelPointer])
    useEffect(
      () => () => {
        removePointerListeners.current?.()
        window.clearTimeout(settleTimer.current)
      },
      [],
    )

    useSegmentedControlFormReset(trackRef, () => {
      cancelPointer()
      resetToDefault()
    })

    // Select an index: request the value through the shared triad (single-fire
    // onChange, no-op / disabled suppressed), then glide / track the pill there.
    // `follow` = stiff tracking spring (drag / rapid keys); `px` overrides the
    // target with a live pointer x during a drag.
    const select = (index: number, opts?: { follow?: boolean; px?: number }): void => {
      const next = items[index]
      if (disabled || next === undefined || next.disabled) return
      if (!pointerActive.current || requestedValue.current !== next.value) setValue(next.value)
      if (pointerActive.current) requestedValue.current = next.value
      lens?.moveTo(opts?.px ?? physicalIndex(index) * segWidth(), opts?.follow ? { follow: true } : undefined)
    }

    // Deflate the magnifier a beat after the LAST move so the bloom brackets the
    // whole soft glide. Re-armed on every step, so a keyboard burst / rapid taps
    // stay one continuous bloom and only deflate once the final glide has landed.
    const scheduleDeflate = (): void => {
      window.clearTimeout(keyGlide.current.timer)
      keyGlide.current.timer = window.setTimeout(() => {
        keyGlide.current.bursting = false
        lens?.release()
        settle()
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
        data-empty={selectedIndex < 0 || undefined}
        data-size={size}
        data-count={items.length}
        data-distribution={distribution}
        className={["lq-segmented-control", glassClassName].filter(Boolean).join(" ")}
        onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
          if (disabled) return
          // Navigate from the roving base: the selected segment, or (with no
          // selection) the first enabled segment the tab-stop rests on.
          const base = tabStopIndex
          let next: number | null = null
          switch (e.key) {
            case "ArrowRight":
              next = stepIndex(items, base, isRtl(trackRef.current) ? -1 : 1)
              break
            case "ArrowDown":
              next = stepIndex(items, base, 1)
              break
            case "ArrowLeft":
              next = stepIndex(items, base, isRtl(trackRef.current) ? 1 : -1)
              break
            case "ArrowUp":
              next = stepIndex(items, base, -1)
              break
            case "Home":
              next = sharedEdgeIndex(items, 1)
              break
            case "End":
              next = sharedEdgeIndex(items, -1)
              break
            default:
              return
          }
          e.preventDefault()
          // No selectable segment (empty / all-disabled) or a clamp at the ends /
          // past disabled → no move. `-1` is the shared not-found sentinel.
          if (next === null || next < 0 || next === base) return
          selectFromKey(next)
          // Roving focus follows the selection (APG radiogroup): focus the newly
          // selected segment's input so the next arrow key continues from it.
          const inputs = e.currentTarget.querySelectorAll<HTMLInputElement>(".lq-segmented-control-input")
          inputs[next]?.focus()
        }}
        onPointerDown={(e: PointerEvent<HTMLDivElement>) => {
          if (disabled || e.button !== 0 || gesturePointer.current !== null) return
          cancelledPointers.current.delete(e.pointerId)
          const idx = indexAtX(e.clientX)
          if (items[idx]?.disabled) return // pressing a disabled segment: ignore
          gesturePointer.current = e.pointerId
          requestedValue.current = undefined
          window.clearTimeout(settleTimer.current)
          window.clearTimeout(keyGlide.current.timer) // cancel any pending deflate
          keyGlide.current.bursting = true
          pointerActive.current = true
          // iOS semantics (spec §Interaction): a drag begins only when the press
          // lands on the ACTIVE pill — a press on a non-active segment is a
          // tap-select, not a drag. So capture the pointer and arm the gesture
          // only for the active pill; a non-active press just tap-selects below.
          if (idx === selectedIndex) {
            e.currentTarget.setPointerCapture(e.pointerId)
            drag.current = { active: true, moved: false, startX: e.clientX, x: physicalIndex(idx) * segWidth() }
          } else {
            removePointerListeners.current = observeSegmentPointer(e.currentTarget, e.pointerId, cancelPointer)
          }
          lens?.grab() // bloom on press
          select(idx) // soft-glide to the pressed segment
        }}
        onPointerMove={(e: PointerEvent<HTMLDivElement>) => {
          const d = drag.current
          if (disabled || gesturePointer.current !== e.pointerId || !d.active) return
          if (!d.moved && Math.abs(e.clientX - d.startX) < DRAG_DEADZONE) return
          d.moved = true
          setDragging(true)
          d.x = indicatorX(e.clientX)
          select(physicalIndex(Math.round(d.x / segWidth())), { follow: true, px: d.x }) // pill tracks the finger 1:1
        }}
        onPointerUp={(e) => {
          if (gesturePointer.current === null || gesturePointer.current !== e.pointerId) return
          removePointerListeners.current?.()
          gesturePointer.current = null
          const d = drag.current
          if (!d.active && !pointerActive.current) return // stray up with no press
          if (d.active) {
            d.active = false
            setDragging(false)
            if (d.moved) {
              // If the release lands on a disabled / out-of-range segment, snap the
              // pill back to the current selection instead of stranding it there (A8).
              const target = physicalIndex(Math.round(d.x / segWidth()))
              if (items[target] === undefined || items[target].disabled) {
                lens?.moveTo(physicalIndex(lensIndex) * segWidth())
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
          window.clearTimeout(settleTimer.current)
          settleTimer.current = window.setTimeout(() => {
            pointerActive.current = false
            settle()
          }, 0)
        }}
        onPointerCancel={(e) => {
          if (gesturePointer.current === e.pointerId) cancelPointer()
        }}
        onLostPointerCapture={(e) => {
          if (gesturePointer.current === e.pointerId) cancelPointer()
        }}
        onAuxClickCapture={(e) => {
          if (e.button !== 0) e.preventDefault()
        }}
        onClickCapture={(e) => {
          const id = (e.nativeEvent as globalThis.PointerEvent).pointerId
          if (e.button !== 0 || (e.detail > 0 && cancelledPointers.current.has(id))) {
            e.preventDefault()
            e.stopPropagation()
          }
        }}
      >
        <Track className="lq-segmented-control-indicator-track">
          <Thumb ref={pillRef} className="lq-segmented-control-indicator" coatClassName="lq-toggle-coat" />
        </Track>
        {items.map((item, i) => (
          // Each segment is a real <input type="radio"> (native semantics +
          // keyboard) visually hidden behind its <label>; the label carries the
          // glass styling and the focus ring (via :has(:focus-visible)). Roving
          // tabindex: exactly one enabled segment is tab-stoppable — the selected
          // one, or (with no selection) the first enabled segment for keyboard entry.
          <label
            key={item.value}
            className="lq-segmented-control-label"
            data-selected={i === selectedIndex || undefined}
          >
            <input
              type="radio"
              name={groupName}
              value={item.value}
              checked={i === selectedIndex}
              disabled={disabled || item.disabled}
              aria-checked={i === selectedIndex}
              aria-disabled={item.disabled || undefined}
              tabIndex={disabled || item.disabled || i !== tabStopIndex ? -1 : 0}
              className="lq-segmented-control-input"
              onChange={() => {
                // Pointer gestures are handled by the pointer handlers (which set
                // pointerActive); this fires only for non-pointer selection
                // (keyboard space / assistive tech), which blooms via the key path.
                if (disabled || pointerActive.current) return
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
  return SegmentedControlRoot
})()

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
export const SegmentedControl = /* @__PURE__ */ Object.assign(SegmentedControlRoot, {
  Item: SegmentedControlItem,
})
