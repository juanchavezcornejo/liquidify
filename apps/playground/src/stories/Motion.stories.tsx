/**
 * Motion — standalone motion primitive demos using useLiquidLens directly.
 *
 * Component-agnostic: developers can copy the useLiquidLens call pattern and
 * tune spring parameters visually before wiring to actual components. Two
 * primitives:
 *
 * - Slide: velocity-coupled lens that stretches along the travel axis.
 * - Bloom: a surface that grows from a point and sharpens as the lens settles.
 */
import { GlassPrimitive, useLiquidLens } from "@liquidify/glass"
import type { Meta, StoryObj } from "@storybook/react"
import { type CSSProperties, type ReactElement, useEffect, useRef, useState } from "react"

const SECTION_LABEL: CSSProperties = {
  fontSize: 11,
  fontWeight: 600,
  textTransform: "uppercase",
  letterSpacing: "0.07em",
  // Theme-aware: Motion is theme-toggleable, so labels flip with <Theme>.
  color: "light-dark(var(--lq-color-label-secondary-light), var(--lq-color-label-secondary-dark))",
  margin: "0 0 14px",
}

const CAPTION: CSSProperties = {
  fontSize: 13,
  color: "light-dark(var(--lq-color-label-secondary-light), var(--lq-color-label-secondary-dark))",
  margin: "10px 0 0",
  maxWidth: 320,
}

/* ------------------------------------------------------------------ slide */

const SLIDE_W = 240

interface SlideProps {
  readonly stiffness: number
  readonly damping: number
  readonly stretchMax: number
}

function SlideDemo({ stiffness, damping, stretchMax }: SlideProps): ReactElement {
  const trackRef = useRef<HTMLDivElement>(null)
  const lens = useLiquidLens(trackRef, {
    shape: "pill",
    positionParams: { stiffness, damping, mass: 1 },
    stretchMax,
  })

  useEffect(() => {
    lens?.moveTo(SLIDE_W / 2, { immediate: true })
  }, [lens])

  const moveTo = (clientX: number): void => {
    const rect = trackRef.current?.getBoundingClientRect()
    if (rect === undefined) return
    const x = Math.max(0, Math.min(SLIDE_W, clientX - rect.left))
    lens?.moveTo(x, { follow: true })
  }

  return (
    <div
      ref={trackRef}
      role="slider"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={50}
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
      style={{ position: "relative", width: SLIDE_W, height: 44, cursor: "pointer", touchAction: "none" }}
    >
      <div
        style={{
          position: "absolute",
          top: "20px",
          width: "100%",
          height: 4,
          borderRadius: 2,
          background: "rgba(120,120,128,0.28)",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: "20px",
          width: "var(--lq-lens-x, 0px)",
          height: 4,
          borderRadius: 2,
          background: "#007aff",
        }}
      />
      <GlassPrimitive
        material="clear"
        perf="high"
        style={{
          position: "absolute",
          top: "50%",
          left: 0,
          transform: "translate(calc(var(--lq-lens-x, 0px) - 50%), -50%)",
          width: "calc(34px + 24px * var(--lq-lens-progress, 0))",
          height: "calc(22px + 16px * var(--lq-lens-progress, 0))",
          borderRadius: "calc((22px + 16px * var(--lq-lens-progress, 0)) / 2)",
        }}
      />
    </div>
  )
}

/* ------------------------------------------------------------------ bloom */

interface BloomProps {
  readonly peakScale: number
}

function BloomDemo({ peakScale }: BloomProps): ReactElement {
  const [open, setOpen] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)
  const lens = useLiquidLens(panelRef, { shape: "rect", peakScale })

  const toggle = (): void => {
    const next = !open
    setOpen(next)
    if (next) lens?.grab()
    else lens?.release()
  }

  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      <button
        type="button"
        onClick={toggle}
        style={{
          padding: "10px 20px",
          borderRadius: 10,
          border: "none",
          background: "#007aff",
          color: "#fff",
          fontSize: 15,
          cursor: "pointer",
          fontFamily: "inherit",
        }}
      >
        {open ? "Close" : "Open"}
      </button>
      <GlassPrimitive
        ref={panelRef}
        perf="high"
        aria-hidden={!open}
        style={{
          position: "absolute",
          left: "50%",
          bottom: "50%",
          width: 200,
          borderRadius: "calc(24px + (1 - var(--lq-lens-progress, 0)) * 60px)",
          padding: "10px 0",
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
        <div style={{ padding: "8px 20px", filter: "blur(calc((1 - var(--lq-lens-progress, 0)) * 8px))" }}>
          {["Action A", "Action B", "Action C"].map((label) => (
            <button
              key={label}
              type="button"
              tabIndex={open ? 0 : -1}
              onClick={toggle}
              style={{
                display: "block",
                width: "100%",
                border: "none",
                background: "none",
                textAlign: "left",
                padding: "8px 0",
                fontSize: 15,
                cursor: "pointer",
                fontFamily: "inherit",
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

/* ------------------------------------------------------------------ page */

interface MotionPageProps {
  readonly stiffness: number
  readonly damping: number
  readonly stretchMax: number
  readonly peakScale: number
}

function MotionPage({ stiffness, damping, stretchMax, peakScale }: MotionPageProps): ReactElement {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 48,
        padding: 8,
      }}
    >
      <section>
        <p style={SECTION_LABEL}>Slide — velocity-coupled stretch</p>
        <SlideDemo stiffness={stiffness} damping={damping} stretchMax={stretchMax} />
        <p style={CAPTION}>
          Drag the lens across the track. Spring stiffness and damping are tunable via controls. stretchMax caps lens
          elongation at peak velocity.
        </p>
      </section>

      <section>
        <p style={SECTION_LABEL}>Bloom — grow from a point</p>
        <BloomDemo peakScale={peakScale} />
        <p style={CAPTION}>
          Tap Open/Close. The lens blooms from the button centre and sharpens as progress settles. peakScale controls
          warp peak amplitude.
        </p>
      </section>
    </div>
  )
}

const meta = {
  title: "Motion",
  component: MotionPage,
  parameters: { layout: "fullscreen" },
  argTypes: {
    stiffness: { control: { type: "range", min: 100, max: 1000, step: 10 } },
    damping: { control: { type: "range", min: 10, max: 80, step: 1 } },
    stretchMax: { control: { type: "range", min: 1.0, max: 2.5, step: 0.05 } },
    peakScale: { control: { type: "range", min: 20, max: 200, step: 5 } },
  },
  args: { stiffness: 260, damping: 20, stretchMax: 1.2, peakScale: 70 },
} satisfies Meta<typeof MotionPage>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
