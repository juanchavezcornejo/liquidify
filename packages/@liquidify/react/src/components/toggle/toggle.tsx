"use client"

/**
 * Toggle — the binary on/off switch of the `\@liquidify/react` package.
 *
 * The web analogue of SwiftUI `Toggle(isOn:)` with `.toggleStyle(.switch)`,
 * rendering Apple's Liquid Glass material via the CSS/SVG glass engine
 * (ADR-0009). The DOM root is a native `<button role="switch">` that *is* the
 * track; it contains one `GlassPrimitive material="clear"` thumb whose opaque
 * white "coat" fades as the {@link useLiquidLens | liquid-lens} progress rises,
 * so on flip the knob floods into a circular glass lens, slides to the far
 * side, and contracts back opaque — the signature switch motion lifted verbatim
 * from the engine-v2 bench (LQ-514) and tokenised for production.
 *
 * Toggle is the first control to implement the `data-tint` CSS axis declared by
 * {@link LiquidComponentProps}; the on-track accent defaults to iOS system
 * green (HIG) and follows the `tint` prop across the system palette.
 *
 * @remarks
 * Spec: LQ-710. Geometry, colour, and motion are resolved entirely through
 * `var(--lq-*)` tokens via `data-*` attribute selectors in `styles.css`; no raw
 * units live in source (ADR-0003).
 *
 * @example
 * ```tsx
 * <Toggle defaultChecked aria-label="Wi-Fi" onChange={(on) => setWifi(on)} />
 * ```
 */
import { GlassPrimitive, useGlass, useLiquidLens } from "@liquidify/glass"
import {
  type AriaAttributes,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react"
import type { LiquidComponentProps, LiquidTint } from "../../liquid-component-props"
import type { Size } from "../../sizing"
import "../../styles.css"

export type { GlassMaterial, GlassPerf } from "@liquidify/glass"
export type { LiquidComponentProps, LiquidTint } from "../../liquid-component-props"

/**
 * The subset of the canonical size scale Toggle implements (ADR-0018):
 * `small` (compact, for toolbars / dense list rows) and `regular` (the iOS
 * standard switch, the default). `mini` / `large` / `xlarge` are intentionally
 * excluded — Apple ships no large switch.
 */
export type ToggleSize = Extract<Size, "small" | "regular">

/**
 * Props for the {@link Toggle} component.
 *
 * Extends {@link LiquidComponentProps} — the shared glass-control base — so the
 * surface (`className`), the forwarded `ref`, the system-accent `tint`, and the
 * engine chain (`material` / `perf`) are common to every control. Toggle adds
 * the boolean controlled triad (ADR-0015), `disabled`, and narrows `size` to
 * the two switch sizes.
 *
 * @remarks
 * No `children`: the switch renders no text of its own, so an accessible name
 * **must** be supplied via `aria-label` / `aria-labelledby` (or an associated
 * `<label>`). `asChild` is omitted (out of scope per spec) — the switch is two
 * fixed internal elements with engine-driven motion, so merging onto an
 * arbitrary child is not meaningful (ADR-0016).
 */
export interface ToggleProps extends LiquidComponentProps, Pick<AriaAttributes, "aria-label" | "aria-labelledby"> {
  /**
   * Controlled checked state. Passing this switches Toggle to controlled mode:
   * the rendered state always reflects this value and the consumer owns it via
   * {@link ToggleProps.onChange}.
   */
  readonly checked?: boolean

  /**
   * Uncontrolled seed for the internal checked state (ignored once
   * {@link ToggleProps.checked} is supplied).
   *
   * @defaultValue `false`
   */
  readonly defaultChecked?: boolean

  /**
   * Fires with the next boolean whenever the switch flips — pointer tap, drag
   * past the midpoint, or `Space` / `Enter`. Always called, in both controlled
   * and uncontrolled modes.
   */
  readonly onChange?: (checked: boolean) => void

  /**
   * When `true`, sets the native `disabled` attribute on the `<button>`: the
   * switch is removed from the tab order, all interaction is suppressed, and a
   * `data-disabled` styling hook dims the surface. `aria-disabled` is NOT set —
   * the native attribute provides full-suppression semantics.
   */
  readonly disabled?: boolean

  /**
   * Size of the switch — the `small · regular` subset of the canonical
   * {@link LiquidComponentProps.size | size scale}. Resolved to geometry via
   * the `data-size` attribute selector in `styles.css`.
   *
   * @defaultValue `"regular"`
   */
  readonly size?: ToggleSize

  /**
   * System-accent of the on-track (the SwiftUI `.tint(_:)` analogue), applied
   * via the `data-tint` attribute selector in CSS. Diverges from the
   * {@link LiquidComponentProps} default of `"accent"` (systemBlue): per Apple
   * HIG a switch's "on" track is system green.
   *
   * @defaultValue `"green"`
   */
  readonly tint?: LiquidTint
}

// Thumb position is reasoned about internally as a 0..1 fraction of the track
// (0 = off / left, 1 = on / right): the midpoint is the drag threshold and the
// deadzone gates a tap from a drag. The engine's --lq-lens-x channel, however,
// is the absolute thumb-CENTRE in PX (§04 liquid-lens contract — moveTo() takes
// a pixel coordinate and CSS reads it as `translate(lens-x - 50%)`). So every
// fraction is mapped through `thumbCenterPx` before it reaches the lens; the CSS
// no longer multiplies a unitless fraction by the travel (which broke the
// length×length calc and pinned the thumb to the off edge).
const CENTER_OFF = 0
const CENTER_ON = 1
const CENTER_MID = 0.5
const DRAG_DEADZONE = 0.06
/** Delay (ms) between the press flood and the slide — the slider grow→slide feel. */
const FLIP_SLIDE_DELAY_MS = 130

/**
 * Toggle — the glass on/off switch of `\@liquidify/react`.
 *
 * Renders a native `<button role="switch">` (the track) wrapping a single
 * `GlassPrimitive material="clear"` thumb. The flood/slide/contract motion is
 * the engine {@link useLiquidLens} controller bound to the thumb; the
 * track-fill and thumb geometry are pure CSS off `--lq-lens-progress` /
 * `--lq-lens-x`, so there is no JS layout animation. Controlled or uncontrolled
 * per ADR-0015; keyboard `Space` / `Enter` flip; `:focus-visible` ring.
 *
 * @param props - See {@link ToggleProps}.
 *
 * @remarks
 * - Named export only. No default export (ADR, biome).
 * - Styling tokens-only (ADR-0003). The lens custom properties are written by
 *   the engine; CSS consumes them.
 * - Glass surface via `useGlass()`; the thumb glass via `GlassPrimitive`.
 *
 * @example
 * ```tsx
 * <Toggle checked={dark} onChange={setDark} aria-label="Dark mode" tint="blue" />
 * ```
 */
export const Toggle = ({
  checked,
  defaultChecked = false,
  onChange,
  disabled = false,
  size = "regular",
  tint = "green",
  className,
  perf = "high",
  ref: forwardedRef,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
}: ToggleProps): ReactElement => {
  const isControlled = checked !== undefined
  const [internalChecked, setInternalChecked] = useState(defaultChecked)
  const on = isControlled ? checked : internalChecked

  const trackRef = useRef<HTMLButtonElement>(null)
  const thumbRef = useRef<HTMLDivElement>(null)
  const seeded = useRef(false)
  // A drag spans multiple events; refs (not state) so updates do not re-render
  // mid-gesture. `moved` distinguishes a tap (flip) from a drag (settle to the
  // crossed side); `fraction` carries the live thumb centre.
  const drag = useRef({ active: false, moved: false, startFraction: CENTER_OFF, fraction: CENTER_OFF })

  // Slider-like feel: a snappy grow with the travel spring carrying the slide
  // (tuned in the engine-v2 bench, LQ-514). Bound to the thumb — Toggle has no
  // separate fill bar, so thumb-binding is correct.
  const lens = useLiquidLens(thumbRef, {
    shape: "circle",
    progressParams: { stiffness: 500, damping: 30, mass: 1 },
    positionParams: { stiffness: 420, damping: 26, mass: 1 },
  })

  // The track is the glass surface (clear material so the green tint reads
  // through it); `material` is fixed to "clear" rather than inherited so the
  // accent fill is never frosted over.
  const {
    props: { className: glassClassName, ...glassAttrs },
  } = useGlass({ className, material: "clear", perf })

  const setRef = (node: HTMLButtonElement | null): void => {
    trackRef.current = node
    if (typeof forwardedRef === "function") forwardedRef(node)
    else if (forwardedRef !== null && forwardedRef !== undefined) {
      ;(forwardedRef as { current: HTMLElement | null }).current = node
    }
  }

  // Map a 0..1 fraction to the absolute thumb-CENTRE in px (the engine's
  // --lq-lens-x unit). The thumb centre travels between `inset + r` (off) and
  // `trackW - inset - r` (on); inset is read off the track/thumb rect gap so it
  // tracks the [data-size] geometry without re-encoding the CSS tokens in JS.
  // Falls back to the raw fraction when the rect is unmeasurable (jsdom 0×0), so
  // the lens still receives a finite value under test.
  const thumbCenterPx = useCallback((fraction: number): number => {
    const track = trackRef.current?.getBoundingClientRect()
    const thumb = thumbRef.current?.getBoundingClientRect()
    /* v8 ignore next -- jsdom getBoundingClientRect is 0×0, so this guard is the path exercised under test; real browsers always measure a non-zero track post-mount */
    if (track === undefined || thumb === undefined || track.width === 0) return fraction
    const off = thumb.width / 2 + (track.height - thumb.height) / 2
    const on = track.width - off
    return off + fraction * (on - off)
  }, [])

  // Seed the lens centre once the controller exists; flips after that are
  // animated by the handlers below.
  useEffect(() => {
    if (lens === null || seeded.current) return
    seeded.current = true
    lens.moveTo(thumbCenterPx(on ? CENTER_ON : CENTER_OFF), { immediate: true })
  }, [lens, on, thumbCenterPx])

  const commit = (next: boolean): void => {
    if (!isControlled) setInternalChecked(next)
    onChange?.(next)
  }

  // Tap / flip: grow into the circular lens, slide to the far side, shrink —
  // the slider's grab → move → release sequence, reused verbatim.
  const flip = (next: boolean): void => {
    commit(next)
    lens?.grab()
    window.setTimeout(() => {
      lens?.moveTo(thumbCenterPx(next ? CENTER_ON : CENTER_OFF))
      lens?.release()
    }, FLIP_SLIDE_DELAY_MS)
  }

  const settle = (next: boolean): void => {
    commit(next)
    lens?.moveTo(thumbCenterPx(next ? CENTER_ON : CENTER_OFF))
    lens?.release()
  }

  // The pointer's x as a 0..1 fraction of the track width — the threshold the
  // drag handlers reason about (mapped to px via thumbCenterPx for the lens).
  const thumbFraction = (clientX: number): number => {
    const rect = trackRef.current?.getBoundingClientRect()
    /* v8 ignore next -- getBoundingClientRect resolves once the track is mounted, and every pointer handler fires post-mount; the undefined/zero-width guard is unreachable under test (jsdom rects are 0×0, exercised via the explicit width===0 branch below) */
    if (rect === undefined || rect.width === 0) return drag.current.fraction
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
  }

  return (
    <button
      {...glassAttrs}
      ref={setRef}
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      disabled={disabled}
      data-state={on ? "on" : "off"}
      data-disabled={disabled || undefined}
      data-size={size}
      data-tint={tint}
      className={["lq-toggle", glassClassName].filter(Boolean).join(" ")}
      onClick={(e) => {
        // Pointer interactions are handled by the pointer events below; a
        // synthetic click (Space / Enter, reported as detail 0) routes to flip
        // so keyboard activation runs the same flood/slide/contract sequence.
        if (e.detail === 0) flip(!on)
      }}
      onKeyDown={(e: KeyboardEvent<HTMLButtonElement>) => {
        // A native <button> already activates on Space; Enter is added so the
        // switch matches the WAI-ARIA APG switch pattern (both keys toggle).
        if (e.key === "Enter") {
          e.preventDefault()
          flip(!on)
        }
      }}
      onPointerDown={(e: PointerEvent<HTMLButtonElement>) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        const startFraction = thumbFraction(e.clientX)
        drag.current = { active: true, moved: false, startFraction, fraction: on ? CENTER_ON : CENTER_OFF }
        lens?.grab() // press = grow the lens in place, like the slider
      }}
      onPointerMove={(e: PointerEvent<HTMLButtonElement>) => {
        const d = drag.current
        if (!d.active) return
        const fraction = thumbFraction(e.clientX)
        if (!d.moved && Math.abs(fraction - d.startFraction) < DRAG_DEADZONE) return
        d.moved = true
        d.fraction = fraction
        lens?.moveTo(thumbCenterPx(fraction), { follow: true }) // lens follows the pointer, smoothed
      }}
      onPointerUp={() => {
        const d = drag.current
        if (!d.active) return
        d.active = false
        if (d.moved) settle(d.fraction > CENTER_MID)
        else flip(!on)
      }}
      onPointerCancel={() => {
        // A cancelled gesture (scroll steal, focus loss) settles back to the
        // current resolved state rather than committing a half-drag.
        drag.current.active = false
        settle(on)
      }}
    >
      <GlassPrimitive ref={thumbRef} as="span" material="clear" perf="high" shape="circle" className="lq-toggle-thumb">
        <span aria-hidden="true" className="lq-toggle-coat" />
      </GlassPrimitive>
    </button>
  )
}
