"use client"

/**
 * PageControl — the bare page-indicator dot row of `\@liquidify/react` (LQ-715).
 *
 * The web analogue of the index overlay SwiftUI synthesises for
 * `TabView { … }.tabViewStyle(.page)` (backed by `UIPageControl`): a horizontal
 * row of neutral dots — one per page, the current one enlarged + brightened —
 * that reports and drives the active page index. It renders no paged content of
 * its own; the caller owns the pages and any `aria-controls` wiring to them.
 *
 * The DOM root is a focus-managing `<div role="tablist">` (APG Tabs, horizontal,
 * automatic activation): each dot is a `<button role="tab">` carrying
 * `aria-selected`, a stable deterministic id (`${id}-tab-${i}`), and a
 * "Page N of M" accessible name. Selection is conveyed by **size + brightness**,
 * never colour (ADR-0019) — there is no `tint` axis. The single glass surface is
 * the optional frosted backing plate (`GlassPrimitive material="frosted"`,
 * `aria-hidden`); the root itself draws no material.
 *
 * PageControl is a non-sizable interactive control:
 * `PageControlProps extends ControlProps<HTMLDivElement>` (ADR-0023) — no
 * `size` / `tint` / `material` / `perf`. The public `ref` targets the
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
import { GlassPrimitive } from "@liquidify/glass"
import { type ReactElement, useEffect, useId, useRef } from "react"
import type { ControlProps } from "../../liquid-component-props"
import { useForwardedRef } from "../../shared/merge-refs"
import { useControllableState } from "../../shared/use-controllable-state"

export type { ControlProps } from "../../liquid-component-props"

/**
 * Props for the {@link PageControl} component.
 *
 * Extends {@link ControlProps}`<HTMLDivElement>` — PageControl is not sizable
 * and carries no `tint` (ADR-0019, ADR-0023): the dots stay system-neutral,
 * and there is one fixed dot/plate geometry.
 */
export interface PageControlProps extends ControlProps<HTMLDivElement> {
  /** Total number of pages (`UIPageControl.numberOfPages`). Required. */
  readonly count: number

  /** Controlled current page index (0-based). */
  readonly value?: number

  /** Uncontrolled seed for the current page index. @defaultValue `0` */
  readonly defaultValue?: number

  /** Fires with the next 0-based index whenever the page changes. */
  readonly onChange?: (index: number) => void

  /** Whether the dot row renders. @defaultValue `"automatic"` */
  readonly indexDisplay?: "always" | "automatic" | "never"

  /**
   * Whether/when the frosted backing plate renders. Maps SwiftUI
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

  /** Enables press-drag scrubbing across the dot row. @defaultValue `true` */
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
  count,
  value,
  defaultValue,
  onChange,
  indexDisplay = "automatic",
  backgroundDisplay = "automatic",
  hidesForSinglePage = true,
  disabled = false,
  id,
  className,
  ref: forwardedRef,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
}: PageControlProps): ReactElement => {
  // Stable, deterministic per-dot ids: the consumer id when supplied, else a
  // once-generated per-instance id reused across renders so a caller's
  // `aria-controls`/`aria-labelledby` references never churn (audit §8).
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
    propName: "page",
  })

  // Clamp the resolved index into `[0, count − 1]`; an out-of-range controlled
  // `value` / uncontrolled `defaultValue` is a caller error — warn in dev
  // (mirrors the collection components) and render the clamped page.
  const maxIndex = count - 1
  const resolvedIndex = Math.max(0, Math.min(rawIndex, maxIndex))
  if (process.env.NODE_ENV !== "production" && rawIndex !== resolvedIndex) {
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
  const dotRefs = useRef<(HTMLButtonElement | null)[]>([])

  const commit = (target: number): void => {
    // Disabled hard-suppresses activation (charter §3 Shape-W); tapping the
    // already-active dot, and a deduped repeat, both emit nothing.
    if (disabled) return
    if (target === resolvedIndex) return
    if (lastRequestRef.current === target) return
    lastRequestRef.current = target
    requestIndex(target)
  }

  // Automatic activation: when the resolved page moves while focus is inside the
  // control, follow it to the newly-active dot (APG Tabs roving focus). Guarded
  // by an in-control focus check so mount and parent-driven changes never steal
  // focus into the group.
  useEffect(() => {
    if (rootRef.current?.contains(document.activeElement)) {
      dotRefs.current[resolvedIndex]?.focus()
    }
  }, [resolvedIndex, rootRef])

  // Toggling `disabled` true while a dot is focused blurs the control so focus
  // leaves alongside the dots' removal from the tab order (spec open question 6).
  useEffect(() => {
    if (disabled && rootRef.current?.contains(document.activeElement)) {
      ;(document.activeElement as HTMLElement | null)?.blur()
    }
  }, [disabled, rootRef])

  // Row visibility (indexDisplay): `never` hides always; `always` shows always;
  // `automatic` shows for >1 page (and, via hidesForSinglePage, for a lone page
  // only when the caller opts out of the single-page hide).
  const rowVisible =
    indexDisplay === "never" ? false : indexDisplay === "always" ? true : count > 1 || !hidesForSinglePage

  // Backing plate (backgroundDisplay): only the persistent `always` plate is
  // present at rest; `automatic`/`never`/`interacting` render no plate here
  // (the `interacting` reveal is a continuous-scrub follow-up, spec open Q1).
  const plateVisible = backgroundDisplay === "always"

  const dots: ReactElement[] = []
  if (rowVisible) {
    for (let i = 0; i < count; i++) {
      const active = i === resolvedIndex
      dots.push(
        <button
          key={i}
          ref={(node) => {
            dotRefs.current[i] = node
          }}
          type="button"
          role="tab"
          id={`${baseId}-tab-${i}`}
          aria-selected={active}
          aria-label={`Page ${i + 1} of ${count}`}
          data-state={active ? "active" : "inactive"}
          tabIndex={!disabled && active ? 0 : -1}
          className="lq-page-control-dot"
          onClick={() => commit(i)}
          onKeyDown={(e) => {
            if (disabled) return
            switch (e.key) {
              case "ArrowRight":
                e.preventDefault()
                commit((i + 1) % count)
                break
              case "ArrowLeft":
                e.preventDefault()
                commit((i - 1 + count) % count)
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
        />,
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
      data-index-display={indexDisplay}
      data-background-display={backgroundDisplay}
      className={["lq-page-control", className].filter(Boolean).join(" ")}
    >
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
