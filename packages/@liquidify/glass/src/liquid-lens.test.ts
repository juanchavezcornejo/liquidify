import { createScheduler, type Scheduler } from "@liquidify/motion"
import { afterEach, describe, expect, it } from "vitest"
import { createLiquidLens } from "./liquid-lens"
import type { GovernorSignals } from "./perf-governor"

/**
 * Liquid lens (§04, LQ-514 follow-up) — the shared morph driver behind the
 * flagship behaviours measured frame-by-frame from `videos/`:
 *
 * - `grab`/`release` springs `--lq-lens-progress` 0↔1 — the rest⇄lens morph
 *   (slider thumb growing into the magnifier, toggle thumb flooding the
 *   track, dropdown panel blooming) — and couples the backdrop warp to it.
 * - `moveTo` springs `--lq-lens-x` with a velocity-coupled
 *   `--lq-lens-stretch` — the segmented indicator stretching along its
 *   travel and the toggle thumb crossing the track.
 *
 * Components map the custom properties to their own geometry in CSS; the
 * controller never touches layout directly.
 */
const NONE: GovernorSignals = {
  reducedMotion: false,
  reducedTransparency: false,
  saveData: false,
  deviceMemory: 8,
}

/** Hand-driven scheduler: collect frame callbacks, advance manually. */
function fakeScheduler(): { scheduler: Scheduler; tick: (dt: number) => void; pending: () => number } {
  let cbs: FrameRequestCallback[] = []
  const scheduler = createScheduler({
    raf: (cb) => {
      cbs.push(cb)
      return cbs.length
    },
    caf: () => {},
  })
  let now = 0
  return {
    scheduler,
    tick(dt: number) {
      now += dt * 1000
      const batch = cbs
      cbs = []
      for (const cb of batch) cb(now)
    },
    pending: () => cbs.length,
  }
}

const makeEl = (): HTMLElement => {
  const el = document.createElement("div")
  document.body.appendChild(el)
  return el
}

const progressOf = (el: HTMLElement): number => Number(el.style.getPropertyValue("--lq-lens-progress") || "0")
const xOf = (el: HTMLElement): number => Number.parseFloat(el.style.getPropertyValue("--lq-lens-x") || "0")
const stretchOf = (el: HTMLElement): number => Number(el.style.getPropertyValue("--lq-lens-stretch") || "1")

afterEach(() => {
  document.body.innerHTML = ""
})

describe("createLiquidLens", () => {
  it("grab() springs --lq-lens-progress toward 1 and mounts the warp", () => {
    const { scheduler, tick } = fakeScheduler()
    const el = makeEl()
    const lens = createLiquidLens({ el, shape: "circle", scheduler, signals: NONE })
    lens.grab()
    // First frame primes the scheduler clock (dt = 0); movement starts on the
    // second.
    tick(0.016)
    tick(0.016)
    const early = progressOf(el)
    expect(early).toBeGreaterThan(0)
    expect(early).toBeLessThan(1)
    expect(el.dataset.lqLens).toBe("live")
    expect(document.querySelector("filter[id^='lq-glass-warp-']")).not.toBeNull()
    for (let i = 0; i < 120; i++) tick(0.016)
    expect(progressOf(el)).toBe(1)
    lens.stop()
  })

  it("never publishes --lq-lens-progress above 1 during the overshoot lobe (A10)", () => {
    const { scheduler, tick } = fakeScheduler()
    const el = makeEl()
    // Deliberately underdamped progress so it overshoots past 1 — the clamp must
    // keep the published channel (and thus the coat opacity `1 - progress`) in
    // [0, 1], with no transparent flash.
    const lens = createLiquidLens({
      el,
      shape: "circle",
      scheduler,
      signals: NONE,
      progressParams: { stiffness: 900, damping: 10, mass: 1 },
    })
    lens.grab()
    let maxProgress = 0
    for (let i = 0; i < 60; i++) {
      tick(0.016)
      maxProgress = Math.max(maxProgress, progressOf(el))
    }
    expect(maxProgress).toBeLessThanOrEqual(1)
    lens.stop()
  })

  it("release() returns the progress to 0 and leaves the frame loop", () => {
    const { scheduler, tick, pending } = fakeScheduler()
    const el = makeEl()
    const lens = createLiquidLens({ el, shape: "pill", scheduler, signals: NONE })
    lens.grab()
    for (let i = 0; i < 120; i++) tick(0.016)
    lens.release()
    for (let i = 0; i < 400 && pending() > 0; i++) tick(0.016)
    expect(progressOf(el)).toBe(0)
    expect(el.dataset.lqLens).toBe("rest")
    expect(pending()).toBe(0)
    lens.stop()
  })

  it("moveTo() springs --lq-lens-x with overshoot and velocity stretch", () => {
    const { scheduler, tick, pending } = fakeScheduler()
    const el = makeEl()
    const lens = createLiquidLens({ el, shape: "pill", scheduler, signals: NONE })
    lens.moveTo(120)
    tick(0.016)
    let overshot = false
    let maxStretch = 1
    for (let i = 0; i < 400 && pending() > 0; i++) {
      tick(0.016)
      if (xOf(el) > 120.5) overshot = true
      maxStretch = Math.max(maxStretch, stretchOf(el))
    }
    // The position spring is deliberately underdamped (the segmented pill
    // lands past the target and pulls back, switch.mov f128-f140).
    expect(overshot).toBe(true)
    expect(maxStretch).toBeGreaterThan(1.02)
    expect(xOf(el)).toBeCloseTo(120, 1)
    expect(stretchOf(el)).toBe(1)
    lens.stop()
  })

  it("moveTo(x, {follow: true}) tracks tightly with no overshoot", () => {
    const { scheduler, tick, pending } = fakeScheduler()
    const el = makeEl()
    const lens = createLiquidLens({ el, shape: "circle", scheduler, signals: NONE })
    // A drag: the target moves every few frames; the follow spring smooths
    // the steps instead of snapping (pointer-follow must not be rough).
    lens.moveTo(40, { follow: true })
    tick(0.016)
    let max = 0
    for (let i = 0; i < 200 && pending() > 0; i++) {
      if (i === 10) lens.moveTo(80, { follow: true })
      if (i === 20) lens.moveTo(120, { follow: true })
      tick(0.016)
      max = Math.max(max, xOf(el))
    }
    // Critically damped: never lands past the last target.
    expect(max).toBeLessThanOrEqual(120.5)
    expect(xOf(el)).toBeCloseTo(120, 1)
    // The smoothing is real: a step is spread over multiple frames.
    lens.moveTo(200, { follow: true })
    tick(0.016)
    tick(0.016)
    expect(xOf(el)).toBeGreaterThan(120)
    expect(xOf(el)).toBeLessThan(190)
    lens.stop()
  })

  it("moveTo(x, {immediate: true}) snaps without scheduling frames", () => {
    const { scheduler, pending } = fakeScheduler()
    const el = makeEl()
    const lens = createLiquidLens({ el, shape: "circle", scheduler, signals: NONE })
    lens.moveTo(80, { immediate: true })
    expect(xOf(el)).toBe(80)
    expect(pending()).toBe(0)
    lens.stop()
  })

  it("travel raises the lens while moving (auto-glass during a slide)", () => {
    const { scheduler, tick, pending } = fakeScheduler()
    const el = makeEl()
    const lens = createLiquidLens({ el, shape: "pill", scheduler, signals: NONE })
    lens.moveTo(270)
    tick(0.016)
    let liveDuringTravel = 0
    for (let i = 0; i < 400 && pending() > 0; i++) {
      tick(0.016)
      if (progressOf(el) > 0.3) liveDuringTravel++
    }
    // switch.mov: the indicator is glass mid-slide without any explicit
    // grab(), then settles back to the opaque rest state.
    expect(liveDuringTravel).toBeGreaterThan(3)
    expect(progressOf(el)).toBe(0)
    expect(el.dataset.lqLens).toBe("rest")
    lens.stop()
  })

  it("idle render mode snaps every channel instantly — zero frames", () => {
    const { scheduler, pending } = fakeScheduler()
    const el = makeEl()
    const lens = createLiquidLens({
      el,
      shape: "circle",
      scheduler,
      signals: { ...NONE, reducedMotion: true },
    })
    lens.grab()
    expect(progressOf(el)).toBe(1)
    // release() in idle mode must snap progress to 0 immediately (no frames).
    lens.release()
    expect(progressOf(el)).toBe(0)
    expect(pending()).toBe(0)
    lens.moveTo(150)
    expect(xOf(el)).toBe(150)
    expect(pending()).toBe(0)
    // Reduced motion freezes both tracks (§04): no warp filter mounts.
    expect(document.querySelector("filter[id^='lq-glass-warp-']")).toBeNull()
    lens.stop()
  })

  it("stop() removes the custom properties and the private warp filter", () => {
    const { scheduler, tick } = fakeScheduler()
    const el = makeEl()
    const lens = createLiquidLens({ el, shape: "pill", scheduler, signals: NONE })
    lens.grab()
    lens.moveTo(60)
    tick(0.016)
    tick(0.016)
    lens.stop()
    expect(el.style.getPropertyValue("--lq-lens-progress")).toBe("")
    expect(el.style.getPropertyValue("--lq-lens-x")).toBe("")
    expect(el.style.getPropertyValue("--lq-lens-stretch")).toBe("")
    expect(el.dataset.lqLens).toBeUndefined()
    expect(document.querySelector("filter[id^='lq-glass-warp-']")).toBeNull()
  })
})
