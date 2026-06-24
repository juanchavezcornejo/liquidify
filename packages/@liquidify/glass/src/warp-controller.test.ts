import { createScheduler, type Scheduler } from "@liquidify/motion"
import { afterEach, describe, expect, it } from "vitest"
import type { GovernorSignals } from "./perf-governor"
import { createWarpController } from "./warp-controller"

/**
 * Warp controller (§04, LQ-514) — the Chrome backdrop-warp track. A
 * per-surface displacement animator: it mounts a private filter (cloning the
 * surface's shape lens), spring-animates the `feDisplacementMap` scale, and
 * routes the surface to it by overriding `--lq-glass-filter` while active.
 * The browser re-samples the live backdrop each frame — no capture (D1).
 * Framework-neutral (§20): plain DOM + the shared motion scheduler.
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

afterEach(() => {
  document.body.innerHTML = ""
})

describe("createWarpController", () => {
  it("mounts a private filter and routes the surface to it on first warp", () => {
    const { scheduler, tick } = fakeScheduler()
    const el = makeEl()
    const warp = createWarpController({ el, shape: "pill", scheduler, signals: NONE, restScale: 44 })
    warp.setTarget(88)
    tick(0.016)
    const priv = document.querySelector("filter[id^='lq-glass-warp-']")
    expect(priv).not.toBeNull()
    expect(el.style.getPropertyValue("--lq-glass-filter")).toBe(`url(#${priv?.id})`)
    warp.stop()
  })

  it("leaves no orphan filter-host after a self-carried warp stops (A10)", () => {
    const { scheduler } = fakeScheduler()
    const warp = createWarpController({ el: makeEl(), shape: "pill", scheduler, signals: NONE, restScale: 44 })
    warp.setTarget(88) // no pre-existing host → carries its own svg.lq-glass-filter-host
    expect(document.querySelectorAll("svg.lq-glass-filter-host")).toHaveLength(1)
    warp.stop()
    expect(document.querySelectorAll("svg.lq-glass-filter-host")).toHaveLength(0)
  })

  it("does not remove a shared carrier while another warp still uses it (A10)", () => {
    const { scheduler: sa } = fakeScheduler()
    const { scheduler: sb } = fakeScheduler()
    const a = createWarpController({ el: makeEl(), shape: "pill", scheduler: sa, signals: NONE, restScale: 44 })
    const b = createWarpController({ el: makeEl(), shape: "pill", scheduler: sb, signals: NONE, restScale: 44 })
    a.setTarget(88) // self-carries
    b.setTarget(88) // reuses the same carrier
    a.stop()
    expect(document.querySelectorAll("svg.lq-glass-filter-host")).toHaveLength(1) // b still uses it
    b.stop()
    expect(document.querySelectorAll("svg.lq-glass-filter-host")).toHaveLength(0)
  })

  it("spring-animates the displacement scale toward the target", () => {
    const { scheduler, tick } = fakeScheduler()
    const el = makeEl()
    const warp = createWarpController({ el, shape: "circle", scheduler, signals: NONE, restScale: 44 })
    warp.setTarget(120)
    // The scheduler's first frame primes the clock (dt = 0); movement starts
    // on the second.
    tick(0.016)
    tick(0.016)
    const disp = document.querySelector("filter[id^='lq-glass-warp-'] feDisplacementMap")
    const first = Number(disp?.getAttribute("scale"))
    for (let i = 0; i < 10; i++) tick(0.016)
    const later = Number(disp?.getAttribute("scale"))
    expect(first).toBeGreaterThan(44)
    expect(later).toBeGreaterThan(first)
    warp.stop()
  })

  it("restores the shared filter and leaves the loop when settled at rest", () => {
    const { scheduler, tick, pending } = fakeScheduler()
    const el = makeEl()
    const warp = createWarpController({ el, shape: "rect", scheduler, signals: NONE, restScale: 44 })
    warp.setTarget(80)
    for (let i = 0; i < 30; i++) tick(0.016)
    warp.setTarget(44)
    for (let i = 0; i < 400 && pending() > 0; i++) tick(0.016)
    expect(el.style.getPropertyValue("--lq-glass-filter")).toBe("")
    expect(pending()).toBe(0)
    warp.stop()
  })

  it("static backdrop / reduced-motion jumps instantly — zero frames", () => {
    const { scheduler, pending } = fakeScheduler()
    const el = makeEl()
    const warp = createWarpController({
      el,
      shape: "pill",
      scheduler,
      signals: { ...NONE, reducedMotion: true },
      restScale: 44,
    })
    warp.setTarget(120)
    // Idle mode: no subscription, no private routing — the static frame stands.
    expect(pending()).toBe(0)
    expect(el.style.getPropertyValue("--lq-glass-filter")).toBe("")
    warp.stop()
  })

  it("stop() removes the private filter and the override", () => {
    const { scheduler, tick } = fakeScheduler()
    const el = makeEl()
    const warp = createWarpController({ el, shape: "pill", scheduler, signals: NONE, restScale: 44 })
    warp.setTarget(100)
    tick(0.016)
    warp.stop()
    expect(document.querySelector("filter[id^='lq-glass-warp-']")).toBeNull()
    expect(el.style.getPropertyValue("--lq-glass-filter")).toBe("")
  })

  it("appends the private filter into a pre-existing shared host (the host.appendChild path)", () => {
    // Pre-create a synchronous filter host so ensurePrivateFilter finds it via
    // querySelector instead of creating its own SVG (covers the host !== null branch).
    const SVG_NS = "http://www.w3.org/2000/svg"
    const host = document.createElementNS(SVG_NS, "svg")
    host.setAttribute("class", "lq-glass-filter-host")
    const defs = document.createElementNS(SVG_NS, "defs")
    host.appendChild(defs)
    document.body.appendChild(host)

    const { scheduler, tick } = fakeScheduler()
    const el = makeEl()
    const warp = createWarpController({ el, shape: "rect", scheduler, signals: NONE, restScale: 44 })
    warp.setTarget(88)
    tick(0.016)
    // The private filter was appended into the shared defs, not a new svg.
    const priv = defs.querySelector("filter[id^='lq-glass-warp-']")
    expect(priv).not.toBeNull()
    warp.stop()
  })
})
