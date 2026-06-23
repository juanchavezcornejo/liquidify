/**
 * Motion — the glass motion primitives, driven directly so a developer can feel
 * each one and tune its springs before wiring it to a component.
 *
 * - Thumb    — the canonical `LENS_PRESETS.thumb` bloom + glide (Toggle / Slider).
 * - Segmented — `LENS_PRESETS.segmented`: velocity-coupled stretch on fast drags.
 * - Warp     — the low-level `createWarpController`: press to pulse the backdrop
 *              displacement on the shared frame scheduler.
 *
 * The lens binds to the moving surface itself, so it writes `--lq-lens-progress`
 * / `--lq-lens-x` / `--lq-lens-stretch` onto that element and the surface blooms,
 * glides, and stretches under one spring system. The Stiffness / Damping controls
 * override each preset's glide so the difference is visible live.
 */
import {
  createWarpController,
  GlassPrimitive,
  getSharedScheduler,
  LENS_PRESETS,
  useLiquidLens,
  type WarpController,
} from "@liquidify/glass"
import { StoryBlock } from "@liquidify/react/story-kit"
import type { Meta, StoryObj } from "@storybook/react"
import { type ReactElement, useEffect, useRef } from "react"

const TRACK_W = 260
const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v))

/* ------------------------------------------------------------------ lens track */

interface TrackProps {
  readonly preset: (typeof LENS_PRESETS)[keyof typeof LENS_PRESETS]
  readonly stiffness: number
  readonly damping: number
}

function LensTrack({ preset, stiffness, damping }: TrackProps): ReactElement {
  const trackRef = useRef<HTMLDivElement>(null)
  const thumbRef = useRef<HTMLDivElement>(null)
  const lens = useLiquidLens(thumbRef, { shape: "pill", ...preset, positionParams: { stiffness, damping, mass: 1 } })

  useEffect(() => {
    lens?.moveTo(TRACK_W / 2, { immediate: true })
  }, [lens])

  const moveTo = (clientX: number): void => {
    const rect = trackRef.current?.getBoundingClientRect()
    if (rect === undefined) return
    lens?.moveTo(clamp(clientX - rect.left, 0, TRACK_W), { follow: true })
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
      style={{ position: "relative", width: TRACK_W, height: 44, cursor: "pointer", touchAction: "none" }}
    >
      <div
        style={{
          position: "absolute",
          top: 20,
          width: "100%",
          height: 4,
          borderRadius: 2,
          background: "var(--lq-color-separator)",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 20,
          width: "var(--lq-lens-x, 0px)",
          height: 4,
          borderRadius: 2,
          background: "var(--lq-color-accent)",
        }}
      />
      <GlassPrimitive
        ref={thumbRef}
        material="clear"
        perf="high"
        shape="pill"
        style={{
          position: "absolute",
          top: "50%",
          left: 0,
          width: "calc(40px + 20px * var(--lq-lens-progress, 0))",
          height: "calc(26px + 12px * var(--lq-lens-progress, 0))",
          borderRadius: "calc((26px + 12px * var(--lq-lens-progress, 0)) / 2)",
          transform: "translate(calc(var(--lq-lens-x, 0px) - 50%), -50%) scaleX(var(--lq-lens-stretch, 1))",
        }}
      />
    </div>
  )
}

/* ------------------------------------------------------------------ warp pulse */

interface WarpProps {
  readonly peakScale: number
  readonly stiffness: number
  readonly damping: number
}

function WarpDemo({ peakScale, stiffness, damping }: WarpProps): ReactElement {
  const ref = useRef<HTMLDivElement>(null)
  const ctrl = useRef<WarpController | null>(null)

  useEffect(() => {
    const el = ref.current
    if (el === null) return
    const controller = createWarpController({
      el,
      shape: "rect",
      scheduler: getSharedScheduler(),
      restScale: 44,
      params: { stiffness, damping, mass: 1 },
    })
    ctrl.current = controller
    return () => controller.stop()
  }, [stiffness, damping])

  return (
    <GlassPrimitive
      role="button"
      tabIndex={0}
      aria-label="Press to warp"
      ref={ref}
      material="clear"
      perf="high"
      onPointerDown={() => ctrl.current?.setTarget(peakScale)}
      onPointerUp={() => ctrl.current?.setTarget(44)}
      onPointerLeave={() => ctrl.current?.setTarget(44)}
      style={{ width: 200, height: 120, borderRadius: 24, cursor: "pointer", touchAction: "none" }}
    />
  )
}

/* ------------------------------------------------------------------ page */

interface MotionPageProps {
  readonly stiffness: number
  readonly damping: number
  readonly peakScale: number
}

function MotionPage({ stiffness, damping, peakScale }: MotionPageProps): ReactElement {
  return (
    <div
      style={{
        fontFamily: "var(--lq-font-family-sans)",
        display: "flex",
        flexDirection: "column",
        gap: 48,
        padding: 24,
      }}
    >
      <StoryBlock
        title="Thumb"
        details="Drag the thumb. It blooms on grab, glides under the position spring, and settles on release — the shared Toggle / Slider feel."
      >
        <LensTrack preset={LENS_PRESETS.thumb} stiffness={stiffness} damping={damping} />
      </StoryBlock>

      <StoryBlock
        title="Segmented"
        details="Same lens with the segmented preset (stretchMax 1.4). Flick fast to see velocity-coupled stretch along the travel axis."
      >
        <LensTrack preset={LENS_PRESETS.segmented} stiffness={stiffness} damping={damping} />
      </StoryBlock>

      <StoryBlock
        title="Warp"
        details="Press and hold the surface to spring the backdrop displacement to peakScale, release to settle back to rest (Chromium only)."
      >
        <WarpDemo peakScale={peakScale} stiffness={stiffness} damping={damping} />
      </StoryBlock>
    </div>
  )
}

const meta = {
  title: "Motion",
  component: MotionPage,
  parameters: { layout: "fullscreen", labScrollable: true },
  argTypes: {
    stiffness: { control: { type: "range", min: 100, max: 1000, step: 10 } },
    damping: { control: { type: "range", min: 10, max: 80, step: 1 } },
    peakScale: { control: { type: "range", min: 20, max: 200, step: 5 } },
  },
  args: { stiffness: 420, damping: 26, peakScale: 120 },
} satisfies Meta<typeof MotionPage>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
