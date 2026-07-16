"use client"

/**
 * Toggle — the binary on/off switch of the `\@liquidify/react` package.
 *
 * The web analogue of SwiftUI `Toggle(isOn:)` with `.toggleStyle(.switch)`,
 * rendering Apple's Liquid Glass material via the CSS/SVG glass engine
 * (ADR-0009). The DOM root is a native `<button role="switch">` that *is* the
 * track; it contains one `GlassPrimitive material="clear"` thumb whose opaque
 * white "coat" fades as the {@link useLiquidLens | liquid-lens} progress rises,
 * so on flip the knob floods into a pill glass magnifier, slides to the far
 * side, and contracts back opaque — the signature switch motion lifted verbatim
 * from the engine-v2 bench (LQ-514) and tokenised for production.
 *
 * Toggle is an interactive control: it extends {@link TintableControlProps}
 * and {@link SizedControlProps}, so it carries the identity axes (`className` /
 * `ref`), the restricted system-colour `tint`, and the `size` axis narrowed to
 * {@link ToggleSize} — but exposes **no** `material` / `perf` / `asChild`. The
 * glass material is a fixed engine detail (`clear`), not a consumer knob, and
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
  useCallback,
  useEffect,
  useRef,
} from "react"
import type { LiquidTintValue, SizedControlProps, TintableControlProps } from "../../liquid-component-props"
import { CheckboxFace } from "../../shared/checkbox-face"
import { PressableContent } from "../../shared/pressable-surface"
import { type LabelProps, TextLabel } from "../../shared/text-label"
import { Thumb } from "../../shared/thumb"
import { Track } from "../../shared/track"
import { useControllableState } from "../../shared/use-controllable-state"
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
 * surface material is the fixed engine detail `clear`, not a consumer knob).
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
   * past the midpoint, or `Space` / `Enter`. Fires at most once per effective
   * flip, in both controlled and uncontrolled modes; a cancelled gesture, a
   * drag settling back on its starting side, a repeated same-value request,
   * or a disabled interaction emits nothing (the shared no-op policy).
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
   * System-accent of the on-track (the SwiftUI `.tint(_:)` analogue), drawn
   * from the restricted {@link LIQUID_COLORS} palette and applied via the
   * `data-tint` attribute selector in CSS. Per Apple HIG a switch's "on" track
   * is system green, so Toggle defaults to `"green"`.
   *
   * For `variant="button"` the `tint` is the button accent — the checked fill
   * and the label colour in both checked and unchecked — following the palette
   * (default systemBlue). Disabled greys the text but keeps the checked tint fill.
   *
   * For `variant="checkbox"` the HIG default is the app **`"accent"`** (system
   * blue) — the checked/mixed box fill — diverging from the switch's green (open
   * question O1, resolved: `"checkbox"` auto-overrides the green default unless
   * an explicit `tint` is supplied). An explicit `tint` always wins.
   *
   * @defaultValue `"green"` (`"accent"` under `variant="checkbox"`)
   */
  readonly tint?: LiquidTintValue

  /**
   * Visual style of the toggle. `"switch"` (default) renders the sliding-thumb
   * switch; `"button"` renders a pill capsule (the SwiftUI `.toggleStyle(.button)`
   * analogue) used for formatting toolbars and single-option on/off buttons — the
   * whole capsule fills with the tint accent when on; `"checkbox"` renders a
   * small rounded-square glass box (leading) with a trailing `children` label
   * (the macOS-family `CheckboxToggleStyle` analogue) — no sliding thumb, no
   * liquid-lens. The checkbox box carries `role="checkbox"`, a structural state
   * glyph (checkmark / dash / empty — ADR-0019), and defaults its `tint` to the
   * app `"accent"` (system blue) per Apple HIG, diverging from the switch green.
   *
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
   * Size of the switch — the `small · regular` subset of the canonical
   * {@link SizedControlProps.size | size scale} (the SwiftUI
   * `.controlSize(_:)` analogue, ADR-0018). Resolved to geometry via
   * `data-size` attribute selectors in `styles.css`; the root stamps
   * `data-size` **unconditionally** (the Button pattern), so both values are
   * always addressable. `mini` / `large` / `xlarge` are excluded — Apple
   * ships no large switch.
   *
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
   * Documented native passthrough (charter §1): fires before Toggle's
   * internal flip on every click event dispatched to the root — a pointer
   * tap's trailing click, the browser's own click synthesis on `Space`, or
   * the programmatic click Toggle dispatches on `Enter`.
   * `event.preventDefault()` suppresses that click's flip **and** the
   * resulting {@link ToggleProps.onChange}.
   *
   * A plain pointer tap defers its commit to this click event (rather than
   * committing in the pointer handlers), and `Enter` routes through a single
   * dispatched click, so cancellation is uniform across the pointer and
   * keyboard (`Space` / `Enter`) paths. A drag settle (past the midpoint) is
   * the one exception: it commits synchronously in `onPointerUp`, so its
   * trailing click is swallowed rather than re-evaluated — documented as NOT
   * click-cancellable. Either way `onClick` still fires exactly once per
   * interaction (the synthesised-click swallow is preserved for drags).
   * Toggle has no `onPress` — its activation IS the value change.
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

  const trackRef = useRef<HTMLButtonElement>(null)
  const thumbRef = useRef<HTMLDivElement>(null)
  const seeded = useRef(false)
  // Guards against a double-flip: a pointer gesture sets this so the trailing
  // synthesised click is swallowed (A8).
  const pointerHandled = useRef(false)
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
  const drag = useRef({ active: false, moved: false, startFraction: CENTER_OFF, fraction: CENTER_OFF })

  // Slider-like feel: a snappy grow with the travel spring carrying the slide
  // (tuned in the engine-v2 bench, LQ-514). Bound to the thumb — Toggle has no
  // separate fill bar, so thumb-binding is correct.
  const lens = useLiquidLens(thumbRef, { shape: "pill", ...LENS_PRESETS.thumb })

  // The track is the glass surface. Both `material` ("clear", so the green tint
  // reads through it) and `perf` ("high", to opt the edge-lensing filter in)
  // are fixed engine details the component owns — neither is a public prop.
  const {
    props: { className: glassClassName, ...glassAttrs },
  } = useGlass({ className, material: "clear", perf: "high" })

  const setRef = (node: HTMLButtonElement | null): void => {
    trackRef.current = node
    if (typeof forwardedRef === "function") forwardedRef(node)
    else if (forwardedRef !== null && forwardedRef !== undefined) {
      ;(forwardedRef as { current: HTMLButtonElement | null }).current = node
    }
  }

  // Map a 0..1 fraction to the absolute thumb-CENTRE in px (the engine's
  // --lq-lens-x unit). The thumb centre travels between `thumb-w/2 + hPad` (off)
  // and `trackW − off` (on), so BOTH rounded ends rest the SAME `hPad` clear of
  // the rim — an explicit horizontal rest-pad, not incidentally re-derived from
  // the vertical gap. hPad is kept EQUAL to the vertical gap `(track-h − thumb-h)
  // /2` (the `--lq-toggle-hpad` token mirrors `--lq-toggle-pad` in CSS), so the
  // resting pill sits in a uniform ring: left/right end-gap == top/bottom gap.
  // The track is widened in CSS so the wide pill has travel room, not a tighter
  // rim. Falls back to the raw fraction when the rect is unmeasurable (jsdom
  // 0×0), so the lens still receives a finite value under test.
  const thumbCenterPx = useCallback((fraction: number): number => {
    const track = trackRef.current?.getBoundingClientRect()
    const thumb = thumbRef.current?.getBoundingClientRect()
    /* v8 ignore next -- jsdom getBoundingClientRect is 0×0, so this guard is the path exercised under test; real browsers always measure a non-zero track post-mount */
    if (track === undefined || thumb === undefined || track.width === 0) return fraction
    const hPad = (track.height - thumb.height) / 2
    const off = thumb.width / 2 + hPad
    const on = track.width - off
    return off + fraction * (on - off)
  }, [])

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
      lens?.moveTo(thumbCenterPx(next ? CENTER_ON : CENTER_OFF))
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
          setOn(mixed ? true : !on)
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
        if (drag.current.active) return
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
      onPointerCancel={() => {
        // A cancelled gesture (scroll steal, focus loss) settles back to the
        // current resolved state rather than committing a half-drag.
        drag.current.active = false
        settle(on)
      }}
    >
      {isCheckbox ? (
        // Checkbox anatomy (spec ## Anatomy): leading box + state glyph, then the
        // trailing label. No thumb / no liquid-lens — the Track/Thumb are absent.
        <CheckboxFace state={dataState} labelProps={labelProps}>
          {children}
        </CheckboxFace>
      ) : (
        <>
          {/* button variant: render the visible label content (icon/text/icon+text)
              inside the pill capsule. The thumb is still in the DOM for engine
              binding but is hidden via CSS — the capsule fill IS the visual. */}
          {variant === "button" && children !== undefined ? (
            <PressableContent className="lq-toggle-btn-label">
              <TextLabel variant="body" color="inherit" {...labelProps}>
                {children}
              </TextLabel>
            </PressableContent>
          ) : null}
          <Track className="lq-toggle-indicator-track">
            <Thumb ref={thumbRef} className="lq-toggle-thumb" coatClassName="lq-toggle-coat" />
          </Track>
        </>
      )}
    </button>
  )
}
