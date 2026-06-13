/**
 * FlagshipMotion — the engine-v2 behaviour bench (LQ-514 exit demo).
 *
 * Recreates the four flagship interactions from `videos/` 1:1 — same panel
 * chrome (white regular panels over the faint grid the videos were shot on),
 * same geometry, same motion. Every surface is a Panels-page-style
 * {@link GlassPrimitive} panel; ALL motion flows through the engine's
 * {@link useLiquidLens} (no component-local animation logic):
 *
 * - **Toggle** (`checkbox.mov`): the thumb floods the whole track as a glass
 *   lens (`grab`), then contracts to the far side (`release` + `moveTo`)
 *   while the fill colour refracts through it.
 * - **Slider** (`slider.mov`): the thumb grows into a transparent magnifier
 *   (`grab`) that follows the pointer (`moveTo` immediate); the blue track
 *   bows through it; contracts opaque on release.
 * - **Segmented** (`switch.mov`): the indicator glides between segments
 *   (`moveTo`) — the velocity-coupled lens turns it to glass mid-slide and
 *   stretches it along the travel, no explicit grab.
 * - **Dropdown** (`selector.mov`): the menu blooms from the trigger
 *   (`grab`) — content sharpens from frost-blur as the lens settles.
 *
 * The opaque rest state is an inner white "coat" whose opacity is
 * `1 - var(--lq-lens-progress)`: at rest the control reads solid (the video
 * rest frames), mid-interaction the coat fades and the glass shows through.
 * Playground is ADR-0003-exempt, so raw px literals are fine here.
 */
import { type GlassMaterial, GlassPrimitive, Material, useLiquidLens, useSurfaceLight } from "@liquidify/glass"
import { type CSSProperties, type ReactElement, useEffect, useRef, useState } from "react"

/* ------------------------------------------------------- panel chrome */

const FRAME_W = 390
const SIDE_PAD = 18
const PANEL_W = FRAME_W - SIDE_PAD * 2
const PANEL_RADIUS = 20

const CAPTION: CSSProperties = {
  margin: "0 0 6px 12px",
  fontSize: "13px",
  fontWeight: 500,
  color: "rgba(60,60,67,0.6)",
}

const PANEL: CSSProperties = {
  position: "relative",
  width: `${PANEL_W}px`,
  borderRadius: `${PANEL_RADIUS}px`,
  display: "flex",
  alignItems: "center",
  boxSizing: "border-box",
}

/** The opaque rest coat: fades out as the lens progress rises. */
const coat = (radius: string): CSSProperties => ({
  position: "absolute",
  inset: 0,
  borderRadius: radius,
  background: "#ffffff",
  boxShadow: "0 2px 6px rgba(0,0,0,0.14)",
  opacity: "calc(1 - var(--lq-lens-progress, 0))",
  pointerEvents: "none",
})

interface RowProps {
  readonly caption: string
  readonly height: number
  readonly children: React.ReactNode
  readonly padding?: string
}

/**
 * One Panels-page-style row: caption above a text-bearing panel. The panel
 * omits `material` so it adopts the settable default (the `Lab material`
 * toolbar global / the page's `material` prop), §24.4.
 */
function PanelRow({ caption, height, children, padding = "0 16px" }: RowProps): ReactElement {
  return (
    <div>
      <p style={CAPTION}>{caption}</p>
      <GlassPrimitive perf="high" style={{ ...PANEL, height: `${height}px`, padding }}>
        {children}
      </GlassPrimitive>
    </div>
  )
}

/* ---------------------------------------------------------- toggle */

const TRACK_W = 56
const TRACK_H = 32
const THUMB = 28
const THUMB_PAD = 2
const THUMB_TRAVEL = TRACK_W - THUMB - THUMB_PAD * 2

function Toggle(): ReactElement {
  const [on, setOn] = useState(false)
  const [flood, setFlood] = useState(false)
  const thumbRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLButtonElement>(null)
  const seeded = useRef(false)
  const drag = useRef({ active: false, moved: false, startX: 0, x: 0 })
  // checkbox.mov timing: flood ~100 ms, contract + travel ~160 ms — both
  // snappier than the slider's grow, and the short travel must land with it.
  const lens = useLiquidLens(thumbRef, {
    shape: "pill",
    progressParams: { stiffness: 500, damping: 30, mass: 1 },
    positionParams: { stiffness: 420, damping: 26, mass: 1 },
  })
  useSurfaceLight(thumbRef, { intensity: 0.3 })

  // Seed the travel position once the controller exists; `on` flips after
  // that are animated by the pointer handlers below.
  useEffect(() => {
    if (lens === null || seeded.current) return
    seeded.current = true
    lens.moveTo(on ? THUMB_TRAVEL : 0, { immediate: true })
  }, [lens, on])

  const settle = (next: boolean): void => {
    setOn(next)
    lens?.moveTo(next ? THUMB_TRAVEL : 0)
    lens?.release()
  }

  // Tap: checkbox.mov f38-f59 — the held inflate floods the track (the
  // registered --lq-flood transition carries the width), then contracts to
  // the far side while the travel spring crosses.
  const floodFlip = (): void => {
    setFlood(true)
    window.setTimeout(() => {
      setFlood(false)
      settle(!on)
    }, 140)
  }

  const thumbX = (clientX: number): number => {
    const rect = trackRef.current?.getBoundingClientRect()
    if (rect === undefined) return drag.current.x
    return Math.max(0, Math.min(THUMB_TRAVEL, clientX - rect.left - THUMB_PAD - THUMB / 2))
  }

  return (
    <button
      ref={trackRef}
      type="button"
      aria-pressed={on}
      data-flagship-toggle=""
      onClick={(e) => {
        // Pointer interactions are handled below; this only serves keyboard
        // activation (synthetic clicks report detail 0).
        if (e.detail === 0) floodFlip()
      }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current = { active: true, moved: false, startX: e.clientX, x: on ? THUMB_TRAVEL : 0 }
        lens?.grab() // press = inflate in place, like the slider's grab
      }}
      onPointerMove={(e) => {
        const d = drag.current
        if (!d.active) return
        if (!d.moved && Math.abs(e.clientX - d.startX) < 4) return
        d.moved = true
        d.x = thumbX(e.clientX)
        lens?.moveTo(d.x, { follow: true }) // lens follows the pointer, smoothed
      }}
      onPointerUp={() => {
        const d = drag.current
        if (!d.active) return
        d.active = false
        if (d.moved) settle(d.x > THUMB_TRAVEL / 2)
        else floodFlip()
      }}
      onPointerCancel={() => {
        drag.current.active = false
        settle(on)
      }}
      style={{
        position: "relative",
        marginLeft: "auto",
        width: `${TRACK_W}px`,
        height: `${TRACK_H}px`,
        borderRadius: `${TRACK_H / 2}px`,
        border: "none",
        padding: 0,
        cursor: "pointer",
        touchAction: "none",
        background: on ? "#34c759" : "rgba(120,120,128,0.32)",
        transition: "background 200ms ease",
      }}
    >
      <GlassPrimitive
        ref={thumbRef}
        material="clear"
        perf="high"
        style={
          {
            position: "absolute",
            // checkbox.mov f38-f45: the thumb first inflates IN PLACE — taller
            // than the track, bulging past its rim (height/width on p) — and
            // only then floods across (--lq-flood, tap path only; a drag keeps
            // the inflated thumb under the pointer instead).
            "--lq-flood": flood ? 1 : 0,
            transition: "--lq-flood 150ms cubic-bezier(0.32, 1, 0.45, 1)",
            top: `calc(${THUMB_PAD}px - 4px * var(--lq-lens-progress, 0))`,
            left: `${THUMB_PAD}px`,
            // Travel rides transform (compositor), not `left` (per-frame
            // layout on a backdrop-filter surface reads rough).
            transform: "translateX(calc(var(--lq-lens-x, 0px) * (1 - var(--lq-flood, 0))))",
            width: `calc(${THUMB}px + 6px * var(--lq-lens-progress, 0) + ${THUMB_TRAVEL - 6}px * var(--lq-flood, 0))`,
            height: `calc(${THUMB}px + 8px * var(--lq-lens-progress, 0))`,
            borderRadius: `calc(${THUMB / 2}px + 4px * var(--lq-lens-progress, 0))`,
          } as CSSProperties
        }
      >
        <span aria-hidden="true" style={coat(`${THUMB / 2}px`)} />
      </GlassPrimitive>
    </button>
  )
}

/* ---------------------------------------------------------- slider */

const SLIDER_TRACK_W = 218

function Slider(): ReactElement {
  const [value, setValue] = useState(0.55)
  const trackRef = useRef<HTMLDivElement>(null)
  const thumbRef = useRef<HTMLDivElement>(null)
  // The lens binds to the TRACK: custom properties inherit, so the thumb AND
  // the blue fill read the same smoothed --lq-lens-x — they can never desync
  // (the fill snapping to raw pointer samples while the thumb springs would
  // read rough). The warp override inherits to the thumb's glass the same way.
  const lens = useLiquidLens(trackRef, { shape: "pill" })
  useSurfaceLight(thumbRef, { intensity: 0.35 })

  useEffect(() => {
    lens?.moveTo(0.55 * SLIDER_TRACK_W, { immediate: true })
  }, [lens])

  const moveTo = (clientX: number): void => {
    const track = trackRef.current
    if (track === null) return
    const rect = track.getBoundingClientRect()
    const next = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
    setValue(next)
    lens?.moveTo(next * SLIDER_TRACK_W, { follow: true })
  }

  return (
    <div style={{ display: "flex", alignItems: "center", gap: "12px", width: "100%" }}>
      <span style={{ fontSize: "15px", color: "rgba(0,0,0,0.85)" }}>Small</span>
      <div
        ref={trackRef}
        data-flagship-slider=""
        role="slider"
        aria-valuenow={Math.round(value * 100)}
        aria-valuemin={0}
        aria-valuemax={100}
        tabIndex={0}
        onPointerDown={(e) => {
          ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
          lens?.grab()
          moveTo(e.clientX)
        }}
        onPointerMove={(e) => {
          if (e.buttons > 0) moveTo(e.clientX)
        }}
        onPointerUp={() => lens?.release()}
        onPointerCancel={() => lens?.release()}
        style={{
          position: "relative",
          width: `${SLIDER_TRACK_W}px`,
          height: "44px",
          cursor: "pointer",
          touchAction: "none",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: "20px",
            width: "100%",
            height: "4px",
            borderRadius: "2px",
            background: "rgba(120,120,128,0.28)",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: "20px",
            width: "var(--lq-lens-x, 0px)",
            height: "4px",
            borderRadius: "2px",
            background: "#007aff",
          }}
        />
        <GlassPrimitive
          ref={thumbRef}
          material="clear"
          perf="high"
          style={{
            position: "absolute",
            top: "50%",
            left: "0",
            // Travel rides transform (compositor), not margin (layout).
            transform: "translate(calc(var(--lq-lens-x, 0px) - 50%), -50%)",
            width: "calc(34px + 24px * var(--lq-lens-progress, 0))",
            height: "calc(22px + 16px * var(--lq-lens-progress, 0))",
            borderRadius: "calc(11px + 6px * var(--lq-lens-progress, 0))",
          }}
        >
          <span aria-hidden="true" style={coat("inherit")} />
        </GlassPrimitive>
      </div>
      <span style={{ fontSize: "15px", color: "rgba(0,0,0,0.85)" }}>Large</span>
    </div>
  )
}

/* ------------------------------------------------------- segmented */

const SEGMENTS = ["A", "B", "C"] as const
const SEG_TRACK_W = PANEL_W - 32
const SEG_W = (SEG_TRACK_W - 6) / SEGMENTS.length

function Segmented(): ReactElement {
  const [active, setActive] = useState(1)
  const pillRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const drag = useRef({ active: false, moved: false, startX: 0, x: SEG_W })
  // switch.mov f124-f143: the indicator stretches spanning toward the next
  // segment at peak slide speed. Elasticity is capped well under the video's
  // adjacent-hop peak: a two-segment glide (A→C) moves ~2× faster, and an
  // uncapped stretch + the travel overshoot pushed the glass far outside the
  // rail. Damping 24 also trims the landing overshoot to ~3%.
  const lens = useLiquidLens(pillRef, {
    shape: "pill",
    stretchMax: 1.45,
    stretchRef: 1400,
    positionParams: { stiffness: 260, damping: 24, mass: 1 },
  })
  useSurfaceLight(pillRef, { intensity: 0.25 })

  useEffect(() => {
    lens?.moveTo(1 * SEG_W, { immediate: true })
  }, [lens])

  const select = (i: number): void => {
    setActive(i)
    lens?.moveTo(i * SEG_W)
    lens?.release()
  }

  const indicatorX = (clientX: number): number => {
    const rect = trackRef.current?.getBoundingClientRect()
    if (rect === undefined) return drag.current.x
    return Math.max(0, Math.min((SEGMENTS.length - 1) * SEG_W, clientX - rect.left - 3 - SEG_W / 2))
  }

  return (
    <div
      ref={trackRef}
      data-flagship-segmented=""
      role="radiogroup"
      onPointerDown={(e) => {
        // Drag starts only from the active segment (iOS semantics); a press
        // elsewhere is a tap select handled by the radio inputs.
        const x = indicatorX(e.clientX)
        if (Math.abs(x - active * SEG_W) > SEG_W / 2) return
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current = { active: true, moved: false, startX: e.clientX, x: active * SEG_W }
        lens?.grab() // press = inflate in place (switch.mov f123-f127)
      }}
      onPointerMove={(e) => {
        const d = drag.current
        if (!d.active) return
        if (!d.moved && Math.abs(e.clientX - d.startX) < 4) return
        d.moved = true
        d.x = indicatorX(e.clientX)
        lens?.moveTo(d.x, { follow: true }) // indicator follows the pointer, smoothed
      }}
      onPointerUp={() => {
        const d = drag.current
        if (!d.active) return
        d.active = false
        if (d.moved) select(Math.round(d.x / SEG_W))
        else lens?.release() // tap on the active segment: deflate in place
      }}
      onPointerCancel={() => {
        drag.current.active = false
        select(active)
      }}
      style={{
        position: "relative",
        display: "grid",
        gridTemplateColumns: `repeat(${SEGMENTS.length}, 1fr)`,
        width: `${SEG_TRACK_W}px`,
        height: "36px",
        borderRadius: "18px",
        background: "rgba(120,120,128,0.22)",
        touchAction: "none",
      }}
    >
      <GlassPrimitive
        ref={pillRef}
        material="clear"
        perf="high"
        style={{
          position: "absolute",
          // switch.mov f123-f127: the indicator inflates in place before the
          // glide stretches it — like the toggle thumb, it grows on both axes
          // and bulges past the track rim (the rail is 36px; the inflated
          // pill reaches 42px), instead of a timid uniform scale.
          top: "calc(3px - 6px * var(--lq-lens-progress, 0))",
          left: "calc(3px - 7px * var(--lq-lens-progress, 0))",
          width: `calc(${SEG_W}px + 14px * var(--lq-lens-progress, 0))`,
          height: "calc(30px + 12px * var(--lq-lens-progress, 0))",
          borderRadius: "calc(15px + 6px * var(--lq-lens-progress, 0))",
          transform: "translateX(var(--lq-lens-x, 0px)) scaleX(var(--lq-lens-stretch, 1))",
        }}
      >
        <span aria-hidden="true" style={coat("15px")} />
      </GlassPrimitive>
      {SEGMENTS.map((label, i) => (
        <label
          key={label}
          style={{
            position: "relative",
            zIndex: 1,
            display: "grid",
            placeItems: "center",
            cursor: "pointer",
            fontSize: "14px",
            fontWeight: active === i ? 600 : 400,
            color: "rgba(0,0,0,0.85)",
          }}
        >
          <input
            type="radio"
            name="lq-flagship-segment"
            checked={active === i}
            onChange={() => {
              // switch.mov f123-f143: inflate in place first (slider's grab),
              // then glide — the velocity coupling keeps it glass mid-flight
              // and the release lands it opaque on the target.
              setActive(i)
              lens?.grab()
              window.setTimeout(() => {
                lens?.moveTo(i * SEG_W)
                lens?.release()
              }, 90)
            }}
            style={{ position: "absolute", opacity: 0, pointerEvents: "none" }}
          />
          {label}
        </label>
      ))}
    </div>
  )
}

/* -------------------------------------------------------- dropdown */

function Dropdown(): ReactElement {
  const [open, setOpen] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)
  // selector.mov: the menu blooms as frost — softer warp than the thumbs.
  const lens = useLiquidLens(panelRef, { shape: "rect", peakScale: 70 })
  useSurfaceLight(panelRef, { intensity: 0.25 })

  const toggleOpen = (): void => {
    const next = !open
    setOpen(next)
    if (next) lens?.grab()
    else lens?.release()
  }

  return (
    <div data-flagship-dropdown="" style={{ position: "relative", width: "100%" }}>
      <button
        type="button"
        aria-expanded={open}
        onClick={toggleOpen}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          width: "100%",
          border: "none",
          background: "none",
          padding: 0,
          cursor: "pointer",
          fontSize: "16px",
          color: "rgba(0,0,0,0.88)",
        }}
      >
        <span>Options</span>
        <span aria-hidden="true" style={{ color: "rgba(60,60,67,0.5)", fontSize: "13px" }}>
          ▼
        </span>
      </button>
      <GlassPrimitive
        ref={panelRef}
        perf="high"
        aria-hidden={!open}
        style={{
          position: "absolute",
          // Anchored to the trigger's middle: horizontally centered on the
          // button (left 50% + translateX -50%) and the panel bottom sitting
          // at the button's vertical center (bottom 50%). The menu pops up
          // out of that point.
          left: "50%",
          bottom: "50%",
          width: "230px",
          // selector.mov f70-f78: the bubble is droplet-round while small and
          // squares out into the panel as it grows.
          borderRadius: "calc(26px + (1 - var(--lq-lens-progress, 0)) * 60px)",
          padding: "10px 0",
          // Grow FROM the middle of the trigger: origin = bottom-center (which
          // sits on the button's centre), scale near-0 → 1 so it blooms from a
          // point to full size. selector.mov f70-f84: frosted while small,
          // sharpening as the lens settles.
          transformOrigin: "50% 100%",
          transform: "translateX(-50%) scale(calc(0.04 + 0.96 * var(--lq-lens-progress, 0)))",
          opacity: "calc(var(--lq-lens-progress, 0) * 2.5)",
          pointerEvents: open ? "auto" : "none",
          visibility: open ? "visible" : "hidden",
          transitionProperty: "visibility",
          transitionDuration: "0s",
          transitionDelay: open ? "0s" : "350ms",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            filter: "blur(calc((1 - var(--lq-lens-progress, 0)) * 8px))",
          }}
        >
          {["Option 3", "Option 2", "Option 1"].map((label) => (
            <button
              key={label}
              type="button"
              tabIndex={open ? 0 : -1}
              onClick={toggleOpen}
              style={{
                border: "none",
                background: "none",
                textAlign: "left",
                padding: "10px 20px",
                fontSize: "16px",
                cursor: "pointer",
                color: "rgba(0,0,0,0.88)",
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </GlassPrimitive>
    </div>
  )
}

/* ------------------------------------------------------------ page */

/** The faint stationery grid the videos were shot over. */
const GRID_BG: CSSProperties = {
  position: "absolute",
  inset: 0,
  background:
    "repeating-linear-gradient(0deg, transparent, transparent 27px, rgba(200,200,205,0.5) 27px, rgba(200,200,205,0.5) 28px)," +
    "repeating-linear-gradient(90deg, transparent, transparent 27px, rgba(200,200,205,0.5) 27px, rgba(200,200,205,0.5) 28px)," +
    "#fdfdfd",
}

/** Props for {@link FlagshipMotion}. */
export interface FlagshipMotionProps {
  /**
   * Default material for the text-bearing panels (the four rows + the dropdown
   * popup). Omit to inherit the `Lab material` toolbar global; set to override
   * it for this page. The interactive glass (toggle/slider/segmented) always
   * stays on its own `clear` lens.
   */
  readonly material?: GlassMaterial
}

/** The four flagship behaviours, video chrome: panels over the grid. */
export function FlagshipMotion({ material }: FlagshipMotionProps = {}): ReactElement {
  const page = (
    <div
      data-flagship-motion=""
      style={{
        position: "relative",
        width: `${FRAME_W}px`,
        padding: "28px 0 36px",
        colorScheme: "light",
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      {/* Registered so the tap-flood can transition (unregistered custom
          properties snap instead of interpolating). */}
      <style>{'@property --lq-flood { syntax: "<number>"; inherits: false; initial-value: 0; }'}</style>
      <div style={GRID_BG} />
      <div
        style={{
          position: "relative",
          display: "flex",
          flexDirection: "column",
          gap: "22px",
          alignItems: "center",
        }}
      >
        <PanelRow caption="Toggle" height={56}>
          <Toggle />
        </PanelRow>
        <PanelRow caption="Size" height={56}>
          <Slider />
        </PanelRow>
        <PanelRow caption="Mode" height={64}>
          <Segmented />
        </PanelRow>
        <PanelRow caption="Selector" height={56}>
          <Dropdown />
        </PanelRow>
      </div>
    </div>
  )
  // A page-level material prop re-scopes the default for the text panels only
  // (nested <Material> re-scopes the default, mounts no second host). Omitted →
  // inherit the Lab-wide toolbar global.
  return material === undefined ? page : <Material default={material}>{page}</Material>
}
