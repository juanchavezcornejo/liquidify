/**
 * FlagshipMotion — the engine-v2 behaviour bench (LQ-514 exit demo).
 *
 * Recreates the four flagship interactions from `videos/` using ONLY engine
 * primitives — no component implementations yet (those are P3):
 *
 * - **Toggle** (`checkbox.mov`): a pill track with a circle thumb that
 *   warp-inflates on press and springs back on release while it slides.
 * - **Slider** (`slider.mov`): a draggable circle thumb that grows into a
 *   magnifying lens (warp + scale) while dragging.
 * - **Segmented** (`switch.mov`): a sliding pill indicator that stretches
 *   toward the chosen segment and settles.
 * - **Dropdown** (`selector.mov`): a glass panel that scales in over the
 *   content with full material.
 *
 * Every surface is a `GlassPrimitive` (shape auto-classified from its
 * measured corner radius, §24.9); motion is `createWarpController`
 * (Chrome backdrop warp) + `useSurfaceLight` (cross-browser sheen) on the
 * shared scheduler. Playground is ADR-0003-exempt, so raw px literals are
 * fine here.
 */
import {
  Backdrop,
  createWarpController,
  GlassPrimitive,
  getSharedScheduler,
  useSurfaceLight,
  type WarpController,
} from "@liquidify/glass"
import { type CSSProperties, type ReactElement, useEffect, useRef, useState } from "react"

const REST_SCALE = 44
const PRESS_SCALE = 110

/** Lazily create a warp controller bound to a surface element. */
function useWarp(ref: React.RefObject<HTMLElement | null>, shape: "pill" | "circle" | "rect"): WarpController | null {
  const [warp, setWarp] = useState<WarpController | null>(null)
  useEffect(() => {
    const el = ref.current
    if (el === null) return
    const controller = createWarpController({ el, shape, scheduler: getSharedScheduler() })
    setWarp(controller)
    return () => controller.stop()
  }, [ref, shape])
  return warp
}

const ROW: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "24px",
  padding: "18px 24px",
}

const LABEL: CSSProperties = {
  width: "110px",
  fontSize: "14px",
  fontWeight: 600,
  color: "light-dark(rgba(0,0,0,0.75), rgba(255,255,255,0.85))",
}

/* ---------------------------------------------------------- toggle */

function Toggle(): ReactElement {
  const [on, setOn] = useState(false)
  const thumbRef = useRef<HTMLDivElement>(null)
  const warp = useWarp(thumbRef, "circle")
  useSurfaceLight(thumbRef, { intensity: 0.3 })

  return (
    <button
      type="button"
      aria-pressed={on}
      data-flagship-toggle=""
      onClick={() => setOn(!on)}
      onPointerDown={() => warp?.setTarget(PRESS_SCALE)}
      onPointerUp={() => warp?.setTarget(REST_SCALE)}
      onPointerLeave={() => warp?.setTarget(REST_SCALE)}
      style={{
        position: "relative",
        width: "64px",
        height: "36px",
        borderRadius: "18px",
        border: "none",
        padding: 0,
        cursor: "pointer",
        background: on ? "rgba(52,199,89,0.9)" : "rgba(120,120,128,0.32)",
        transition: "background 220ms ease",
      }}
    >
      <GlassPrimitive
        ref={thumbRef}
        material="clear"
        perf="high"
        style={{
          position: "absolute",
          top: "2px",
          left: on ? "30px" : "2px",
          width: "32px",
          height: "32px",
          borderRadius: "16px",
          transition: "left 260ms cubic-bezier(0.32, 1.4, 0.45, 1)",
        }}
      >
        <span aria-hidden="true" />
      </GlassPrimitive>
    </button>
  )
}

/* ---------------------------------------------------------- slider */

function Slider(): ReactElement {
  const [value, setValue] = useState(0.55)
  const [dragging, setDragging] = useState(false)
  const trackRef = useRef<HTMLDivElement>(null)
  const thumbRef = useRef<HTMLDivElement>(null)
  const warp = useWarp(thumbRef, "circle")
  useSurfaceLight(thumbRef, { intensity: 0.35 })

  const moveTo = (clientX: number): void => {
    const track = trackRef.current
    if (track === null) return
    const rect = track.getBoundingClientRect()
    setValue(Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)))
  }

  return (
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
        setDragging(true)
        warp?.setTarget(PRESS_SCALE)
        moveTo(e.clientX)
      }}
      onPointerMove={(e) => {
        if (dragging) moveTo(e.clientX)
      }}
      onPointerUp={() => {
        setDragging(false)
        warp?.setTarget(REST_SCALE)
      }}
      style={{
        position: "relative",
        width: "260px",
        height: "36px",
        cursor: "pointer",
        touchAction: "none",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: "15px",
          width: "100%",
          height: "6px",
          borderRadius: "3px",
          background: "rgba(120,120,128,0.28)",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: "15px",
          width: `${value * 100}%`,
          height: "6px",
          borderRadius: "3px",
          background: "rgba(0,122,255,0.9)",
        }}
      />
      <GlassPrimitive
        ref={thumbRef}
        material="clear"
        perf="high"
        style={{
          position: "absolute",
          top: dragging ? "-4px" : "2px",
          left: `calc(${value * 100}% - ${dragging ? 22 : 16}px)`,
          width: dragging ? "44px" : "32px",
          height: dragging ? "44px" : "32px",
          borderRadius: "50%",
          transition: "width 180ms ease, height 180ms ease, top 180ms ease",
        }}
      >
        <span aria-hidden="true" />
      </GlassPrimitive>
    </div>
  )
}

/* ------------------------------------------------------- segmented */

const SEGMENTS = ["A", "B", "C"] as const

function Segmented(): ReactElement {
  const [active, setActive] = useState(1)
  const pillRef = useRef<HTMLDivElement>(null)
  const warp = useWarp(pillRef, "pill")
  useSurfaceLight(pillRef, { intensity: 0.25 })

  return (
    <div
      data-flagship-segmented=""
      role="radiogroup"
      style={{
        position: "relative",
        display: "grid",
        gridTemplateColumns: `repeat(${SEGMENTS.length}, 90px)`,
        height: "40px",
        borderRadius: "20px",
        background: "rgba(120,120,128,0.22)",
      }}
    >
      <GlassPrimitive
        ref={pillRef}
        material="regular"
        perf="high"
        style={{
          position: "absolute",
          top: "3px",
          left: `calc(${active} * 90px + 3px)`,
          width: "84px",
          height: "34px",
          borderRadius: "17px",
          transition: "left 300ms cubic-bezier(0.3, 1.35, 0.5, 1)",
        }}
      >
        <span aria-hidden="true" />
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
            fontWeight: active === i ? 700 : 500,
            color: "light-dark(rgba(0,0,0,0.85), rgba(255,255,255,0.9))",
          }}
        >
          <input
            type="radio"
            name="lq-flagship-segment"
            checked={active === i}
            onChange={() => {
              setActive(i)
              warp?.setTarget(PRESS_SCALE)
              window.setTimeout(() => warp?.setTarget(REST_SCALE), 180)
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
  useSurfaceLight(panelRef, { intensity: 0.25 })

  return (
    <div data-flagship-dropdown="" style={{ position: "relative" }}>
      <GlassPrimitive
        as="button"
        type="button"
        material="regular"
        perf="high"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        style={{
          width: "200px",
          height: "44px",
          borderRadius: "14px",
          border: "none",
          cursor: "pointer",
          fontSize: "14px",
          color: "rgba(0,122,255,1)",
        }}
      >
        <span>Options ▾</span>
      </GlassPrimitive>
      {open && (
        <GlassPrimitive
          ref={panelRef}
          material="regular"
          perf="high"
          style={{
            position: "absolute",
            bottom: "52px",
            left: 0,
            width: "200px",
            borderRadius: "18px",
            padding: "8px 0",
            transformOrigin: "bottom left",
            animation: "lq-flagship-pop 240ms cubic-bezier(0.3, 1.3, 0.5, 1)",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column" }}>
            {["Option 3", "Option 2", "Option 1"].map((label) => (
              <button
                key={label}
                type="button"
                onClick={() => setOpen(false)}
                style={{
                  border: "none",
                  background: "none",
                  textAlign: "left",
                  padding: "10px 18px",
                  fontSize: "15px",
                  cursor: "pointer",
                  color: "light-dark(rgba(0,0,0,0.88), rgba(255,255,255,0.92))",
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </GlassPrimitive>
      )}
    </div>
  )
}

/* ------------------------------------------------------------ page */

/** The four flagship behaviours over a busy backdrop, engine primitives only. */
export function FlagshipMotion(): ReactElement {
  return (
    <Backdrop type="low">
      <style>{"@keyframes lq-flagship-pop { from { opacity: 0; transform: scale(0.85); } }"}</style>
      <div data-flagship-motion="" style={{ display: "flex", flexDirection: "column", padding: "24px" }}>
        <div style={ROW}>
          <span style={LABEL}>Toggle</span>
          <Toggle />
        </div>
        <div style={ROW}>
          <span style={LABEL}>Slider</span>
          <Slider />
        </div>
        <div style={ROW}>
          <span style={LABEL}>Segmented</span>
          <Segmented />
        </div>
        <div style={ROW}>
          <span style={LABEL}>Dropdown</span>
          <Dropdown />
        </div>
      </div>
    </Backdrop>
  )
}
