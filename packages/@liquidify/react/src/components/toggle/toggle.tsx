"use client"

/**
 * Toggle — the binary on/off switch of the `\@liquidify/react` package.
 *
 * The web analogue of SwiftUI `Toggle(isOn:)` with `.toggleStyle(.switch)`,
 * rendering Apple's Liquid Glass material via the CSS/SVG glass engine
 * (ADR-0009). The DOM root is a native `<button role="switch">` that *is* the
 * track; it contains one `GlassPrimitive` thumb whose opaque
 * white "coat" fades as the {@link useLiquidLens | liquid-lens} progress rises,
 * so on flip the knob floods into a pill glass magnifier, slides to the far
 * side, and contracts back opaque — the signature switch motion lifted verbatim
 * from the engine-v2 bench (LQ-514) and tokenised for production.
 *
 * Toggle is an interactive control: it extends {@link TintableControlProps}
 * and {@link SizedControlProps}, so it carries the identity axes (`className` /
 * `ref`), the restricted system-colour `tint`, and the `size` axis narrowed to
 * {@link ToggleSize} — but exposes **no** `material` / `perf` / `asChild`. The
 * track and thumb inherit the enclosing glass settings, and
 * the switch is two fixed internal elements, so `asChild` composition is out
 * of scope (ADR-0016). Toggle is the first control to implement the
 * `data-tint` CSS axis; the on-track accent defaults to iOS system green (HIG)
 * and follows the `tint` prop across the {@link LIQUID_COLORS} palette. The
 * public `ref` targets the concrete `HTMLButtonElement` (charter §4) — the
 * `<button role="switch">` track IS the rendered root, so there is no wrapper
 * to diverge from the documented type. A documented `onClick` escape hatch
 * (charter §1) fires before the internal flip on every native click event.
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
import { LENS_PRESETS, useGlass, useLiquidLens } from "@liquidify/glass"
import {
  type AriaAttributes,
  type KeyboardEvent,
  type MouseEventHandler,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  useEffect,
  useRef,
} from "react"
import type { LiquidTintValue, SizedControlProps, TintableControlProps } from "../../liquid-component-props"
import { useForwardedRef } from "../../shared/merge-refs"
import type { LabelProps } from "../../shared/text-label"
import { ToggleContent } from "../../shared/toggle-content"
import { toggleThumbFraction } from "../../shared/toggle-geometry"
import { useControllableState } from "../../shared/use-controllable-state"
import { useToggleThumbGeometry } from "../../shared/use-toggle-thumb-geometry"
import type { Size } from "../../sizing"

export type {
  LiquidColor,
  LiquidTintValue,
  SizedControlProps,
  TintableControlProps,
} from "../../liquid-component-props"

/** The subset of the canonical size scale Toggle implements (ADR-0018). */
export type ToggleSize = Extract<Size, "small" | "regular">

/**
 * Props for the {@link Toggle} component.
 *
 * Extends {@link TintableControlProps} (the restricted system-colour `tint`)
 * and {@link SizedControlProps} (the `size` axis, narrowed to
 * {@link ToggleSize}) — Toggle is a sized, tintable interactive control
 * (charter §7). It inherits the surface (`className`) and the forwarded
 * `ref`, but — like every control — exposes **no** `material` / `perf` (the
 * surface inherits the surrounding glass settings).
 * It adds the boolean controlled triad (ADR-0015), `disabled`, and the
 * documented `onClick` native escape hatch.
 *
 * @remarks
 * No `asChild`: the switch is two fixed internal elements with engine-driven
 * motion, so merging onto an arbitrary child is not meaningful (ADR-0016) —
 * Toggle does not extend `SlottableProps`, so `asChild` type-rejects rather
 * than being silently accepted-and-ignored (A15). Under the default
 * `"switch"` variant the control renders no text of its own, so an
 * accessible name **must** be supplied via `aria-label` / `aria-labelledby`
 * (or an associated `<label>`).
 */
export interface ToggleProps
  extends TintableControlProps,
    SizedControlProps,
    Pick<AriaAttributes, "aria-label" | "aria-labelledby"> {
  /**
   * Visible label content for the `"button"` variant (the iOS `.toggleStyle(.button)` analogue).
   * When supplied with `variant="button"`, this content renders inside the pill capsule —
   * an icon glyph, text, or an icon+text pair — and the capsule sizes to it.
   * Ignored — documented, not silent — for the default `"switch"` variant (a
   * switch renders no visible text of its own).
   *
   * children role: `label` (charter §8).
   *
   * @remarks
   * `aria-label` / `aria-labelledby` is STILL required even when `children` is set,
   * because the visible children may be an icon without an accessible text label.
   */
  readonly children?: ReactNode

  /**
   * Per-instance typography override for the `"button"`-variant label, forwarded
   * to the internal {@link Text} (ADR-0028). Token-backed axes only; the HIG
   * default is `variant="body"` with `color="inherit"`, so the label keeps the
   * button's state colour (accent unchecked, on-fill checked, grey disabled).
   * Applies only when {@link ToggleProps.children} is a string/number — an icon
   * or icon+text element passes through unwrapped.
   */
  readonly labelProps?: LabelProps

  /**
   * Sets the checked state in controlled mode. Omit it to manage changes internally from defaultChecked.
   */
  readonly checked?: boolean

  /**
   * Sets the initial checked state in uncontrolled mode.
   * @defaultValue `false`
   */
  readonly defaultChecked?: boolean

  /**
   * Receives the next checked state once per effective change. A canceled gesture or unchanged value emits no change.
   */
  readonly onChange?: (checked: boolean) => void

  /**
   * Disables the control and removes it from the tab order.
   * @defaultValue false
   */
  readonly disabled?: boolean

  /**
   * Sets the active color. An explicit tint overrides the variant default.
   * @defaultValue - variant="switch" → "green"
   * - variant="button" → "green"
   * - variant="checkbox" → "accent"
   */
  readonly tint?: LiquidTintValue

  /**
   * Selects a sliding switch, a button whose fill indicates its state, or a checkbox with a leading mark. The checkbox also supports a mixed state.
   * @defaultValue `"switch"`
   */
  readonly variant?: "switch" | "button" | "checkbox"

  /**
   * Tri-state DISPLAY overlay for `variant="checkbox"` (the AppKit
   * `NSButton.allowsMixedState` / `NSControl.StateValue.mixed` lineage) — a
   * **web-only extension** with no SwiftUI `Toggle` equivalent. When `true` the
   * box announces `aria-checked="mixed"` (`data-state="mixed"`) and paints a dash
   * glyph, while the underlying value contract stays boolean: `checked` /
   * `onChange` never carry `"mixed"`. Activating a mixed box commits a concrete
   * `onChange(true)` (the WAI-ARIA APG default). Ignored — documented, not
   * silent — under `"switch"` / `"button"` (a switch has no tri-state).
   *
   * @defaultValue `false`
   */
  readonly indeterminate?: boolean

  /**
   * Sets the size of the toggle.
   * @defaultValue `"regular"`
   */
  readonly size?: ToggleSize

  /**
   * Forwarded ref to the rendered element — the native
   * `<button role="switch">` track itself (charter §4 truthful ref; there is
   * no wrapper element to diverge from this type).
   */
  readonly ref?: Ref<HTMLButtonElement>

  /**
   * Runs once for a pointer or keyboard click before the checked state changes. Prevent the default to cancel the click and its change callback. A completed switch drag commits on pointer release before its trailing click.
   */
  readonly onClick?: MouseEventHandler<HTMLButtonElement>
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
 * Toggle — the glass switch, checkbox or button control.
 * Native activation and gesture ownership share one root; ToggleContent keeps
 * the fixed anatomy described above without introducing a wrapper.
 * @param props - See {@link ToggleProps}.
 */
export const Toggle = ({
  children,
  labelProps,
  checked,
  defaultChecked = false,
  onChange,
  disabled = false,
  tint,
  variant = "switch",
  indeterminate = false,
  size = "regular",
  className,
  ref: forwardedRef,
  onClick,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
}: ToggleProps): ReactElement => {
  // The shared controlled/uncontrolled state machine (audit §6.1): mode is
  // resolved per render from `checked !== undefined`, `defaultChecked` seeds
  // once, and the default no-op policy suppresses same-value requests — so a
  // cancelled gesture settling back to the current side emits no onChange (§7).
  const [on, setOn] = useControllableState<boolean>({
    value: checked,
    defaultValue: defaultChecked,
    onChange,
    componentName: "Toggle",
    propName: "checked",
  })

  const [trackRef, setRef] = useForwardedRef<HTMLButtonElement>(forwardedRef)
  const thumbRef = useRef<HTMLDivElement>(null)
  const { resolvedOn, thumbCenterPx } = useToggleThumbGeometry(on, trackRef, thumbRef)
  const seeded = useRef(false)
  // Guards against a double-flip: a pointer gesture sets this so the trailing
  // synthesised click is swallowed (A8).
  const pointerHandled = useRef(false)
  // Disabling can release capture before the physical pointer is released. If
  // re-enabled while that pointer is still held, its eventual native click is
  // still part of the cancelled gesture. Keep this separate from drag-settle
  // click deduplication; keyboard/programmatic clicks (detail=0) remain valid.
  const cancelledPointers = useRef(new Set<number>())
  // A plain (non-moved) pointer tap grabbed the lens in onPointerDown but
  // committed nothing in onPointerUp — it is awaiting its trailing click. If
  // the consumer preventDefault()s that click, the lens must still settle
  // back onto the current side, or the thumb stays flooded forever.
  const tapPending = useRef(false)
  // The flip-slide timer id — cleared on a new flip (no overlapping slides) and on
  // unmount (no work after teardown) (A10).
  const flipTimer = useRef(0)
  // A drag spans multiple events; refs (not state) so updates do not re-render
  // mid-gesture. `moved` distinguishes a tap (flip) from a drag (settle to the
  // crossed side); `fraction` carries the live thumb centre.
  const drag = useRef({ active: false, pointerId: 0, moved: false, startFraction: CENTER_OFF, fraction: CENTER_OFF })

  // Slider-like feel: a snappy grow with the travel spring carrying the slide
  // (tuned in the engine-v2 bench, LQ-514). Bound to the thumb — Toggle has no
  // separate fill bar, so thumb-binding is correct.
  const lens = useLiquidLens(thumbRef, { shape: "pill", ...LENS_PRESETS.thumb })

  // The track and thumb inherit the same scoped glass settings.
  const {
    props: { className: glassClassName, ...glassAttrs },
  } = useGlass({ className })

  // Re-key on `on`: seed immediately on first paint, then glide on every later
  // change — controlled OR uncontrolled — so a parent-driven flip repositions the
  // glass thumb instead of freezing at the mount position (A2). `seeded` only
  // chooses immediate-vs-animated; the gesture handlers below still drive the
  // grab/release feel for direct interaction.
  useEffect(() => {
    if (lens === null) return
    lens.moveTo(thumbCenterPx(on ? CENTER_ON : CENTER_OFF), { immediate: !seeded.current })
    seeded.current = true
  }, [lens, on, thumbCenterPx])

  // Tap / flip: grow into the pill magnifier, slide to the far side, shrink —
  // the slider's grab → move → release sequence, reused verbatim.
  const flip = (next: boolean): void => {
    setOn(next)
    lens?.grab()
    window.clearTimeout(flipTimer.current)
    flipTimer.current = window.setTimeout(() => {
      // Read the committed value: a parent can reject or supersede this request.
      lens?.moveTo(thumbCenterPx(resolvedOn.current ? CENTER_ON : CENTER_OFF))
      lens?.release()
    }, FLIP_SLIDE_DELAY_MS)
  }

  // Clear the pending flip-slide timer on unmount so it never fires into a torn-
  // down tree (A10).
  useEffect(() => () => window.clearTimeout(flipTimer.current), [])

  // Settle after a drag or cancel: the lens always glides to the resolved
  // side, but the state request routes through the shared no-op policy — a
  // settle onto the CURRENT side (cancelled gesture, same-side release) is a
  // no-op and emits no onChange (§7).
  const settle = (next: boolean): void => {
    setOn(next)
    const destination = checked === undefined ? next : resolvedOn.current
    lens?.moveTo(thumbCenterPx(destination ? CENTER_ON : CENTER_OFF))
    lens?.release()
  }

  const thumbFraction = (clientX: number): number =>
    toggleThumbFraction(trackRef.current, clientX, drag.current.fraction)

  // Disabling interrupts ownership before any later captured event can commit.
  useEffect(() => {
    if (!disabled) return
    const active = drag.current
    const interrupted = active.active || tapPending.current
    if (interrupted) cancelledPointers.current.add(active.pointerId)
    active.active = false
    active.moved = false
    tapPending.current = false
    pointerHandled.current = false
    window.clearTimeout(flipTimer.current)
    if (trackRef.current?.hasPointerCapture?.(active.pointerId)) {
      trackRef.current.releasePointerCapture(active.pointerId)
    }
    if (interrupted) {
      lens?.moveTo(thumbCenterPx(on ? CENTER_ON : CENTER_OFF))
      lens?.release()
    }
  }, [disabled, lens, on, thumbCenterPx, trackRef])

  // Variant/state resolution — the checkbox tri-state overlay + tint auto-default.
  const isCheckbox = variant === "checkbox"
  // `indeterminate` is a checkbox-only DISPLAY overlay: it announces `mixed` and
  // paints the dash glyph while the underlying boolean value is untouched
  // (ignored — documented — under switch/button, which have no tri-state).
  const mixed = isCheckbox && indeterminate
  // Resting visual state — mixed wins over on/off for the checkbox.
  const dataState = mixed ? "mixed" : on ? "on" : "off"
  // HIG tint default is variant-dependent (open question O1, resolved): the
  // switch on-track is green, the checkbox-on box is the app accent (system
  // blue, `--lq-color-accent`). An explicit `tint` always wins.
  const resolvedTint = tint ?? (isCheckbox ? "accent" : "green")
  // A checkbox with no inferable accessible name (no aria-label/-labelledby and a
  // non-text label — e.g. icon-only children) is NOT exposed as a checkbox: an
  // unlabelled checkbox is a defect, so the role is withheld rather than shipped.
  const checkboxNamed =
    ariaLabel !== undefined ||
    ariaLabelledby !== undefined ||
    typeof children === "string" ||
    typeof children === "number"
  const role = isCheckbox ? (checkboxNamed ? "checkbox" : undefined) : "switch"
  // Role + aria-checked travel together, so aria-checked never lands on an
  // implicit `button` role (the nameless checkbox) that does not support it.
  const roleProps: { role?: "checkbox" | "switch"; "aria-checked"?: boolean | "mixed" } =
    role === undefined ? {} : { role, "aria-checked": mixed ? "mixed" : on }

  return (
    <button
      {...glassAttrs}
      {...roleProps}
      ref={setRef}
      type="button"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      disabled={disabled}
      data-state={dataState}
      data-disabled={disabled || undefined}
      data-tint={resolvedTint}
      data-variant={variant !== "switch" ? variant : undefined}
      data-size={size}
      className={["lq-toggle", glassClassName].filter(Boolean).join(" ")}
      onClick={(e) => {
        // Escape hatch (charter §1): the consumer's onClick fires first, on
        // every click event dispatched to the root — a pointer tap's trailing
        // click, or the browser's own click synthesis on Space.
        if (disabled) return
        onClick?.(e)
        // preventDefault() suppresses THIS click's flip (and, transitively,
        // onChange). A plain pointer tap defers its commit to this click (see
        // onPointerUp) precisely so it is cancellable here, uniformly with the
        // keyboard (Space / Enter) path.
        if (e.defaultPrevented) {
          // A cancelled tap still grabbed the lens in onPointerDown — settle
          // it back onto the current side so the thumb does not stay flooded.
          // The state request is a same-value no-op, so no onChange (§7).
          if (tapPending.current) {
            tapPending.current = false
            settle(on)
          }
          return
        }
        tapPending.current = false
        const clickPointer =
          "pointerId" in e.nativeEvent && typeof e.nativeEvent.pointerId === "number"
            ? e.nativeEvent.pointerId
            : undefined
        if (
          e.detail > 0 &&
          (clickPointer === undefined
            ? cancelledPointers.current.size > 0
            : cancelledPointers.current.has(clickPointer))
        ) {
          if (clickPointer === undefined) cancelledPointers.current.clear()
          else cancelledPointers.current.delete(clickPointer)
          return
        }
        // A drag settle already committed synchronously in onPointerUp — its
        // trailing click is swallowed here (not retroactively cancellable,
        // documented). A plain tap did NOT commit in onPointerUp, so its
        // trailing click reaches this point and performs the flip.
        if (pointerHandled.current) return
        // Checkbox: fixed geometry, no thumb / no liquid-lens — commit the value
        // directly (no grab/slide/contract). Activating a `mixed` box commits a
        // concrete `onChange(true)` (WAI-ARIA APG default, O3); otherwise it
        // flips the underlying boolean.
        if (isCheckbox) {
          // A mixed overlay is a distinct user intent even when its backing
          // boolean is already true. Preserve ordinary no-op suppression in
          // every other path, including cancelled pointer taps.
          if (mixed && on) onChange?.(true)
          else setOn(mixed ? true : !on)
          return
        }
        flip(!on)
      }}
      onKeyDown={(e: KeyboardEvent<HTMLButtonElement>) => {
        // A native <button> already activates on Space; Enter is added so the
        // switch matches the WAI-ARIA APG switch pattern (both keys toggle).
        // preventDefault() suppresses the browser's own Enter→click synthesis,
        // then a single programmatic click is dispatched so Enter routes
        // through the same onClick escape hatch as a pointer tap and Space —
        // consumer onClick fires, and its preventDefault() cancels the flip
        // uniformly (charter §1 rule 3).
        if (e.key === "Enter") {
          e.preventDefault()
          e.currentTarget.click()
        }
      }}
      onPointerDown={(e: PointerEvent<HTMLButtonElement>) => {
        // A second pointer landing mid-gesture (multi-touch) must not re-grab
        // the lens or reset the drag (F19) — the first pointer keeps
        // ownership until its gesture resolves.
        if (disabled || variant !== "switch" || e.button !== 0 || drag.current.active) return
        cancelledPointers.current.delete(e.pointerId)
        e.currentTarget.setPointerCapture(e.pointerId)
        const startFraction = thumbFraction(e.clientX)
        drag.current = {
          active: true,
          pointerId: e.pointerId,
          moved: false,
          startFraction,
          fraction: on ? CENTER_ON : CENTER_OFF,
        }
        lens?.grab() // press = grow the lens in place, like the slider
      }}
      onPointerMove={(e: PointerEvent<HTMLButtonElement>) => {
        const d = drag.current
        if (disabled || variant !== "switch" || !d.active || d.pointerId !== e.pointerId) return
        const fraction = thumbFraction(e.clientX)
        if (!d.moved && Math.abs(fraction - d.startFraction) < DRAG_DEADZONE) return
        d.moved = true
        d.fraction = fraction
        lens?.moveTo(thumbCenterPx(fraction), { follow: true }) // lens follows the pointer, smoothed
      }}
      onPointerUp={(e) => {
        const d = drag.current
        if (disabled || variant !== "switch" || !d.active || d.pointerId !== e.pointerId) return
        d.active = false
        if (d.moved) {
          // A drag settle commits synchronously here — documented as NOT
          // click-cancellable. Mark the gesture handled so the trailing
          // synthesised click is swallowed instead of re-flipping (A8);
          // reset next macrotask so a later keyboard click still activates.
          pointerHandled.current = true
          window.setTimeout(() => {
            pointerHandled.current = false
          }, 0)
          settle(d.fraction > CENTER_MID)
        } else {
          // A plain tap (no move) does NOT commit here — it defers to the
          // trailing click event (see onClick) so a consumer's preventDefault()
          // can cancel it uniformly with the keyboard (Space / Enter) path
          // (charter §1 rule 3). The browser always dispatches a click after a
          // genuine pointer tap on a native <button>. Mark the tap pending so
          // a preventDefault()ed click still settles the grabbed lens.
          tapPending.current = true
        }
      }}
      onLostPointerCapture={(e) => {
        if (!drag.current.active || drag.current.pointerId !== e.pointerId) return
        cancelledPointers.current.add(e.pointerId)
        drag.current.active = false
        tapPending.current = false
        lens?.moveTo(thumbCenterPx(on ? CENTER_ON : CENTER_OFF))
        lens?.release()
      }}
      onPointerCancel={(e) => {
        if (!drag.current.active || drag.current.pointerId !== e.pointerId) return
        cancelledPointers.current.add(e.pointerId)
        // A cancelled gesture (scroll steal, focus loss) settles back to the
        // current resolved state rather than committing a half-drag.
        drag.current.active = false
        lens?.moveTo(thumbCenterPx(on ? CENTER_ON : CENTER_OFF))
        lens?.release()
      }}
    >
      <ToggleContent
        checkbox={isCheckbox}
        state={dataState}
        labelProps={labelProps}
        variant={variant}
        thumbRef={thumbRef}
      >
        {children}
      </ToggleContent>
    </button>
  )
}
