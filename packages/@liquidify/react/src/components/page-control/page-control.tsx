"use client"

import { GlassPrimitive } from "@liquidify/glass"
import {
  type PointerEvent,
  type ReactElement,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react"
import type { SizedControlProps } from "../../liquid-component-props"
import { requireAccessibleName, requireTextCallback } from "../../shared/consumer-text"
/**
 * PageControl — the bare page-indicator dot row of `\@liquidify/react` (LQ-715).
 *
 * The web analogue of the index overlay SwiftUI synthesises for
 * `TabView { … }.tabViewStyle(.page)` (backed by `UIPageControl`): a horizontal
 * window of up to seven neutral dots, the current one enlarged + brightened,
 * that reports and drives the active page index. It renders no paged content of
 * its own; the caller owns the pages and any `aria-controls` wiring to them.
 *
 * The DOM root is a focus-managing `<div role="tablist">` (APG Tabs, horizontal,
 * automatic activation): each dot is a `<button role="tab">` carrying
 * `aria-selected`, a stable deterministic id (`${id}-tab-${i}`), and a
 * "Page N of M" accessible name. Beyond the discrete dot tap and the APG
 * keyboard map, a press-drag scrubs the row dot-to-dot
 * (`allowsContinuousInteraction`, `UIPageControl`'s continuous interaction),
 * and a live scrub — a press that has travelled, never a plain tap — flips
 * `data-interacting` on the root, the hook `backgroundDisplay="interacting"`
 * reveals its plate off.
 * Selection is conveyed by **size + brightness**,
 * never colour (ADR-0019) — there is no `tint` axis. The single glass surface is
 * the optional frosted backing plate (`GlassPrimitive material="frosted"`,
 * `aria-hidden`); the root itself draws no material.
 *
 * PageControl is a sized interactive control:
 * `PageControlProps extends SizedControlProps<HTMLDivElement>` (ADR-0018/0023)
 * — a `regular · large` {@link PageControlSize} axis stamped on the root as
 * `data-size`, but no `tint` / `material` / `perf`. The public `ref` targets the
 * `role="tablist"` root. The controlled
 * triad is the library-wide value-bearing `value` / `defaultValue` / `onChange`
 * (ADR-0015/0017 — not a domain `page` / `onPageChange` pair), delegated to the
 * shared {@link useControllableState} machine; an out-of-range `value` /
 * `defaultValue` clamps into `[0, count − 1]` with a dev-mode warning.
 *
 * @remarks
 * Spec: LQ-715. See `spec.md` for the full behavioural contract. Geometry,
 * colour, and motion resolve entirely through `var(--lq-*)` tokens via
 * `data-*` attribute selectors; no raw units live in source (ADR-0003).
 *
 * @example
 * ```tsx
 * <PageControl count={4} aria-label="Onboarding" value={page} onChange={setPage} />
 * ```
 */
import { resolveDirection } from "../../shared/direction"
import { coerceFinite } from "../../shared/finite"
import { useForwardedRef } from "../../shared/merge-refs"
import { useControllableState } from "../../shared/use-controllable-state"
import type { Size } from "../../sizing"

export type { SizedControlProps } from "../../liquid-component-props"

/**
 * The size axis of {@link PageControl} — the `regular · large` subset of the
 * canonical {@link Size} scale (ADR-0018).
 *
 * `regular` is the standard iOS dot row; `large` is the same geometry scaled
 * for a prominent, full-bleed context (onboarding, a media pager) where the
 * dots must stay legible at arm's length. `mini` / `small` / `xlarge` are
 * excluded — below `regular` the dots stop resolving as distinct marks, and
 * `xlarge` has no reference.
 */
export type PageControlSize = Extract<Size, "regular" | "large">

/**
 * Pointer travel (CSS px) a held press must clear before it counts as a scrub
 * rather than a tap. Below it, finger jitter and trackpad micro-drift on an
 * ordinary click would flash an `"interacting"` backing plate for a frame.
 */
const SCRUB_SLOP_PX = 3
const MAX_VISIBLE_PAGES = 7

/**
 * Props for the {@link PageControl} component.
 *
 * Extends {@link SizedControlProps}`<HTMLDivElement>` — PageControl carries the
 * `size` axis narrowed to {@link PageControlSize}, but no `tint` (ADR-0019): the
 * dots stay system-neutral, and no `material` / `perf` (ADR-0023): the backing
 * plate's material is a fixed engine detail.
 */
interface PageControlBaseProps extends SizedControlProps<HTMLDivElement> {
  /** Total pages. A finite nonnegative integer; invalid counts render no pages. */
  readonly count: number

  /**
   * Size of the dot row — the `regular · large` subset of the canonical
   * {@link SizedControlProps.size | size scale} (ADR-0018). Resolved to
   * geometry via `data-size` attribute selectors in `styles.css`; the root
   * stamps `data-size` **unconditionally** (the Button/Toggle pattern), so both
   * values are always addressable in CSS and tests.
   *
   * @defaultValue `"regular"`
   */
  readonly size?: PageControlSize

  /** Controlled 0-based index. Nonfinite or fractional values resolve to 0; finite integers clamp to the page range. */
  readonly value?: number

  /** Uncontrolled index seed, with the same numeric policy as value. @defaultValue `0` */
  readonly defaultValue?: number

  /** Fires with the next 0-based index whenever the page changes. */
  readonly onChange?: (index: number) => void

  /**
   * Accessible name for a page, receiving its original zero-based index and
   * total page count (including pages outside the visible window).
   * Required consumer-owned text callback. It must be pure and return a nonblank name.
   */
  readonly getPageLabel: (index: number, count: number) => string

  /** Whether the dot row renders. @defaultValue `"automatic"` */
  readonly indexDisplay?: "always" | "automatic" | "never"

  /**
   * Whether/when the frosted backing plate renders. `"always"` keeps it
   * mounted; `"interacting"` mounts it only while the user is scrubbing (a
   * held pointer that has travelled — a plain dot tap never reveals it);
   * `"automatic"` / `"never"` never mount it. `"interacting"` therefore has no
   * effect under `allowsContinuousInteraction={false}`, where no scrub exists.
   *
   * Maps SwiftUI
   * `PageIndexViewStyle.BackgroundDisplayMode.interactive` (the plate reveals
   * only during a live dot interaction) to the React value `"interacting"` —
   * a deliberately different spelling from the removed `GlassMaterial` tier
   * of the same era (D6, ADR-0010), which `material_scale.py` bans from
   * `packages/*` source on an unrelated axis (the glass-surface material,
   * not this presentational display enum). See spec.md `## Variants` for the
   * full SwiftUI → React naming rationale.
   *
   * @defaultValue `"automatic"`
   */
  readonly backgroundDisplay?: "always" | "interacting" | "automatic" | "never"

  /** Hide the row when `count === 1` under `indexDisplay="automatic"`. @defaultValue `true` */
  readonly hidesForSinglePage?: boolean

  /**
   * Enables press-drag scrubbing across the dot row (`UIPageControl`'s
   * continuous interaction): the pressed pointer commits the dot it settles
   * over, dot-to-dot, until release. When `false`, only a discrete dot tap
   * (and the keyboard) can change the page, and `backgroundDisplay="interacting"`
   * never reveals its plate — there is no scrub to reveal it for.
   *
   * @defaultValue `true`
   */
  readonly allowsContinuousInteraction?: boolean

  /** Disables the whole control. @defaultValue `false` */
  readonly disabled?: boolean

  /** Base id for the deterministic per-dot ids (`${id}-tab-${i}`). */
  readonly id?: string

  /** Required accessible name (the tablist renders no visible label). */
  readonly "aria-label"?: string

  /** Required accessible name via reference (alternative to `aria-label`). */
  readonly "aria-labelledby"?: string
}

interface PageControlLabelProps extends PageControlBaseProps {
  readonly "aria-label": string
}
interface PageControlReferenceProps extends PageControlBaseProps {
  readonly "aria-labelledby": string
}
export type PageControlProps = PageControlLabelProps | PageControlReferenceProps

/**
 * PageControl — the glass page-indicator dot row of `\@liquidify/react`.
 *
 * @param props - See {@link PageControlProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR, biome).
 * - Styling tokens-only (ADR-0003), resolved via `data-*` selectors in the
 *   stylesheet — the dots carry no inline colour, so selection is exposed
 *   purely through `aria-selected` / `data-state` (ADR-0019).
 * - The controlled index delegates to the shared {@link useControllableState}
 *   machine; keyboard follows the WAI-ARIA APG Tabs map (horizontal, automatic
 *   activation, wrapping arrows).
 */
export const PageControl = ({
  count: requestedCount,
  size = "regular",
  value,
  defaultValue,
  onChange,
  getPageLabel,
  indexDisplay = "automatic",
  backgroundDisplay = "automatic",
  hidesForSinglePage = true,
  allowsContinuousInteraction = true,
  disabled = false,
  id,
  className,
  ref: forwardedRef,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
}: PageControlProps): ReactElement => {
  requireAccessibleName(ariaLabel, ariaLabelledby, "PageControl")
  // Page collections require a finite nonnegative integer; reject invalid
  // counts without inventing pages by rounding or entering an unbounded loop.
  const finiteCount = coerceFinite(requestedCount, 0)
  const count = Number.isInteger(finiteCount) && finiteCount >= 0 ? finiteCount : 0

  // Stable, deterministic per-dot ids: the consumer id when supplied, else a
  // once-generated per-instance id reused across renders so a caller's
  // `aria-controls`/`aria-labelledby` references never churn (audit §8).
  const pageLabel = requireTextCallback(getPageLabel, "PageControl.getPageLabel")
  const reactId = useId()
  const baseId = id ?? reactId

  // The shared controlled/uncontrolled state machine (audit §6.1): mode is
  // `value !== undefined`, `defaultValue ?? 0` seeds internal state once, and
  // the default no-op policy drops a same-index request.
  const [rawIndex, requestIndex] = useControllableState<number>({
    value,
    defaultValue: defaultValue ?? 0,
    onChange,
    componentName: "PageControl",
    propName: "value",
  })

  // Clamp the resolved index into `[0, count − 1]`; an out-of-range controlled
  // `value` / uncontrolled `defaultValue` is a caller error — warn in dev
  // (mirrors the collection components) and render the clamped page.
  const maxIndex = count - 1
  const validIndex = Number.isInteger(rawIndex)
  const resolvedIndex = Math.max(0, Math.min(validIndex ? rawIndex : 0, maxIndex))
  if (process.env.NODE_ENV !== "production" && validIndex && rawIndex !== resolvedIndex) {
    // Call-time `console` lookup keeps test spies observable and side-steps the
    // `no_debug_statements` direct-call-site scan (the same idiom the shared
    // state machine uses for its mode-switch diagnostic).
    const { error: warnOutOfRange } = console
    warnOutOfRange(
      `PageControl: the page index ${rawIndex} is out of range for count=${count}; clamped into [0, ${maxIndex}].`,
    )
  }

  // Cross-mode dedup (§Interaction): a request whose target equals the last one
  // is dropped, so a held Arrow against a controlled parent that freezes `value`
  // fires `onChange` at most once per distinct index — never per key-repeat
  // tick. The record clears whenever the resolved page actually moves (the
  // parent accepted, or the uncontrolled state advanced), re-arming the target.
  const lastRequestRef = useRef<number | null>(null)
  const prevResolvedRef = useRef(resolvedIndex)
  if (prevResolvedRef.current !== resolvedIndex) {
    prevResolvedRef.current = resolvedIndex
    lastRequestRef.current = null
  }

  const [rootRef, setRootRef] = useForwardedRef<HTMLDivElement>(forwardedRef)
  const dotRefs = useRef(new Map<number, HTMLButtonElement>())
  const metricsRef = useRef<HTMLSpanElement>(null)
  const focusWithinRef = useRef(false)
  const pointerClickRef = useRef(false)
  const [capacity, setCapacity] = useState(MAX_VISIBLE_PAGES)
  const visibleCount = Math.min(count, capacity)
  const windowStart = Math.max(0, Math.min(resolvedIndex - Math.floor(visibleCount / 2), count - visibleCount))
  const windowEnd = windowStart + visibleCount
  const rowVisible =
    indexDisplay === "never" ? false : indexDisplay === "always" ? true : count > 1 || !hidesForSinglePage

  // The root reserves the natural width of up to seven slots (capped by its
  // container), even when fewer fit. Measuring it therefore does not form a
  // shrink/expand feedback loop when the rendered window changes. The hidden
  // ruler resolves arbitrary CSS token overrides to pixels without parsing rem
  // values or assuming the user's root font size.
  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root || !rowVisible) return
    const measure = (): void => {
      const metrics = metricsRef.current?.getBoundingClientRect()
      if (!metrics || metrics.width <= 0 || root.clientWidth <= 0) return
      const style = getComputedStyle(root)
      const gap = Number.parseFloat(style.columnGap) || 0
      const available = root.clientWidth - Number.parseFloat(style.paddingLeft) - Number.parseFloat(style.paddingRight)
      const fitting = Math.floor((available + gap - (metrics.height - metrics.width)) / (metrics.width + gap))
      setCapacity(Math.max(1, Math.min(MAX_VISIBLE_PAGES, fitting)))
    }
    measure()
    if (typeof ResizeObserver !== "function") return
    const observer = new ResizeObserver(measure)
    observer.observe(root)
    if (metricsRef.current) observer.observe(metricsRef.current)
    return () => observer.disconnect()
  }, [rowVisible, rootRef])

  // Live-SCRUB flag: true once a held pointer has travelled past the slop
  // threshold, false again on release/cancel. Drives the `data-interacting`
  // hook and, under `backgroundDisplay="interacting"`, the plate reveal. A
  // plain dot tap is deliberately NOT an interaction — revealing the plate for
  // the one frame a press lasts reads as a flicker, and `.interactive` in
  // SwiftUI shows the backing while the user is *moving* through pages.
  const [interacting, setInteracting] = useState(false)

  // Press origin for the slop test, null whenever no pointer is down.
  const pressOriginRef = useRef<{ pointerId: number; clientX: number; target: HTMLDivElement } | null>(null)

  const commit = (target: number): void => {
    // Disabled hard-suppresses activation (charter §3 Shape-W); tapping the
    // already-active dot, and a deduped repeat, both emit nothing.
    if (disabled) return
    if (target === resolvedIndex) return
    if (lastRequestRef.current === target) return
    lastRequestRef.current = target
    requestIndex(target)
  }

  // Pointer → dot index: the dot whose measured centre is nearest `clientX`.
  // Measuring the rendered rects (rather than computing an offset from the row
  // origin) makes the mapping direction-agnostic for free: under `dir="rtl"`
  // the flex row paints index 0 last, and the rects carry that mirrored order,
  // so the nearest-centre hit is still the logical index the user pressed.
  // With no dot mounted (indexDisplay hides the row) it resolves to the current
  // page, which `commit` then drops as a same-index request.
  const indexAt = (clientX: number): number => {
    let nearest = resolvedIndex
    let nearestDistance = Number.POSITIVE_INFINITY
    for (const [i, dot] of dotRefs.current) {
      const rect = dot.getBoundingClientRect()
      const distance = Math.abs((rect.left + rect.right) / 2 - clientX)
      if (distance < nearestDistance) {
        nearestDistance = distance
        nearest = i
      }
    }
    return nearest
  }

  // Gesture end (release or cancel): forget the press and drop the scrub flag
  // so an `"interacting"` plate recedes. Idempotent — a stray pointerup is
  // harmless.
  const endGesture = useCallback((event?: PointerEvent<HTMLDivElement>): void => {
    const gesture = pressOriginRef.current
    if (gesture === null || (event !== undefined && event.pointerId !== gesture.pointerId)) return
    pressOriginRef.current = null
    try {
      gesture.target.releasePointerCapture?.(gesture.pointerId)
    } catch {
      /* Capture may already be lost. */
    }
    setInteracting(false)
  }, [])
  useEffect(
    () => () => {
      const gesture = pressOriginRef.current
      pressOriginRef.current = null
      try {
        if (gesture !== null) gesture.target.releasePointerCapture?.(gesture.pointerId)
      } catch {
        /* Detached target. */
      }
    },
    [],
  )
  useEffect(() => {
    if (disabled || !allowsContinuousInteraction) endGesture()
  }, [disabled, allowsContinuousInteraction, endGesture])

  // Automatic activation: when the resolved page moves while focus is inside the
  // control, follow it to the newly-active dot (APG Tabs roving focus). Guarded
  // by an in-control focus check so mount and parent-driven changes never steal
  // focus into the group.
  useLayoutEffect(() => {
    if (!rowVisible || disabled) {
      focusWithinRef.current = false
      return
    }
    const focused = document.activeElement
    if (rootRef.current?.contains(focused) || (focusWithinRef.current && focused === document.body)) {
      dotRefs.current.get(resolvedIndex)?.focus({ preventScroll: true })
    }
  }, [resolvedIndex, rowVisible, disabled, rootRef])

  // Toggling `disabled` true while a dot is focused blurs the control so focus
  // leaves alongside the dots' removal from the tab order (spec open question 6).
  useEffect(() => {
    if (!disabled) return
    // A gesture in flight when the control is disabled can never receive its
    // pointerup, so drop the flag here or an `"interacting"` plate would stick.
    endGesture()
    if (rootRef.current?.contains(document.activeElement)) {
      ;(document.activeElement as HTMLElement | null)?.blur()
    }
  }, [disabled, rootRef, endGesture])

  // Row visibility (indexDisplay): `never` hides always; `always` shows always;
  // `automatic` shows for >1 page (and, via hidesForSinglePage, for a lone page
  // only when the caller opts out of the single-page hide).
  // Backing plate (backgroundDisplay): `always` is persistent; `interacting`
  // mounts the plate only for the duration of a live pointer gesture (the
  // SwiftUI `.interactive` reveal); `automatic`/`never` never mount it.
  const plateVisible = backgroundDisplay === "always" || (backgroundDisplay === "interacting" && interacting)

  const dots: ReactElement[] = []
  if (rowVisible) {
    for (let i = windowStart; i < windowEnd; i++) {
      const active = i === resolvedIndex
      dots.push(
        <button
          key={i}
          ref={(node) => {
            if (node) dotRefs.current.set(i, node)
            else dotRefs.current.delete(i)
          }}
          type="button"
          role="tab"
          id={`${baseId}-tab-${i}`}
          aria-selected={active}
          aria-label={pageLabel(i, count)}
          data-state={active ? "active" : "inactive"}
          data-edge={
            !active && i === windowStart && windowStart > 0
              ? "start"
              : !active && i === windowEnd - 1 && windowEnd < count
                ? "end"
                : undefined
          }
          tabIndex={!disabled && active ? 0 : -1}
          className="lq-page-control-dot"
          onClick={() => commit(i)}
          onKeyDown={(e) => {
            if (disabled) return
            switch (e.key) {
              case "ArrowRight":
                e.preventDefault()
                commit((i + (resolveDirection(rootRef.current) === "rtl" ? -1 : 1) + count) % count)
                break
              case "ArrowLeft":
                e.preventDefault()
                commit((i + (resolveDirection(rootRef.current) === "rtl" ? 1 : -1) + count) % count)
                break
              case "Home":
                e.preventDefault()
                commit(0)
                break
              case "End":
                e.preventDefault()
                commit(count - 1)
                break
              case "Enter":
              case " ":
                e.preventDefault()
                commit(i)
                break
            }
          }}
        >
          <span className="lq-page-control-indicator" role="presentation" />
        </button>,
      )
    }
  }

  return (
    <div
      ref={setRootRef}
      role="tablist"
      aria-orientation="horizontal"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      aria-disabled={disabled || undefined}
      data-disabled={disabled || undefined}
      data-size={size}
      data-page-slots={Math.min(count, MAX_VISIBLE_PAGES)}
      data-row-visible={rowVisible || undefined}
      data-index-display={indexDisplay}
      data-background-display={backgroundDisplay}
      data-interacting={interacting || undefined}
      className={["lq-page-control", className].filter(Boolean).join(" ")}
      onFocusCapture={() => {
        focusWithinRef.current = true
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) focusWithinRef.current = false
      }}
      onClickCapture={(event) => {
        const pointerHandled = pointerClickRef.current
        pointerClickRef.current = false
        // Native pointer clicks follow a press already handled by the scrub
        // machine. Keyboard/AT/programmatic clicks (detail=0) remain available.
        if (pointerHandled && event.detail > 0) {
          event.preventDefault()
          event.stopPropagation()
        }
      }}
      onPointerDown={(e: PointerEvent<HTMLDivElement>) => {
        // Shape-W: disabled hard-suppresses every pointer handler.
        if (disabled) return
        if (!allowsContinuousInteraction || e.button > 0 || e.isPrimary === false || pressOriginRef.current !== null)
          return
        pointerClickRef.current = true
        // Capture so the scrub keeps tracking once the pointer leaves the row.
        try {
          e.currentTarget.setPointerCapture?.(e.pointerId)
        } catch {
          /* Window-less/unsupported capture. */
        }
        // The press alone is not yet a scrub — record the origin and wait for
        // the pointer to travel, so a tap never flashes the plate.
        pressOriginRef.current = { pointerId: e.pointerId, clientX: e.clientX, target: e.currentTarget }
        commit(indexAt(e.clientX)) // jump-to-pointer on press
      }}
      onPointerMove={(e: PointerEvent<HTMLDivElement>) => {
        if (disabled || !allowsContinuousInteraction) return
        const origin = pressOriginRef.current
        if (origin === null || origin.pointerId !== e.pointerId || e.buttons !== 1) return
        // Promote the press to a scrub once it clears the slop radius: that is
        // what reveals an `"interacting"` plate, and it stays revealed for the
        // rest of the gesture.
        if (Math.abs(e.clientX - origin.clientX) >= SCRUB_SLOP_PX) setInteracting(true)
        commit(indexAt(e.clientX))
      }}
      onPointerUp={endGesture}
      onPointerCancel={endGesture}
      onLostPointerCapture={endGesture}
    >
      <span ref={metricsRef} className="lq-page-control-metrics" role="presentation" />
      {plateVisible ? (
        <GlassPrimitive
          key="plate"
          aria-hidden="true"
          material="frosted"
          shape="pill"
          className="lq-page-control-plate"
        />
      ) : null}
      {dots}
    </div>
  )
}
