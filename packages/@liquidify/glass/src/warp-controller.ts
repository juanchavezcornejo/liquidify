import { isSettled, type Scheduler, type SpringParams, type SpringState, stepSpring } from "@liquidify/motion"
import type { BackdropType } from "./Backdrop"
import { FILTER_HOST_SELECTOR } from "./filter-host"
import type { GovernorSignals } from "./perf-governor"
import { readGovernorSignals } from "./perf-governor"
import { deriveRenderMode } from "./render-mode"
import { type GlassShape, shapeLensMapUri } from "./shape"

/** Options for {@link createWarpController}. */
export interface WarpControllerOptions {
  /** The glass surface element to warp. */
  readonly el: HTMLElement
  /** Silhouette whose lens map the private filter clones (§04). */
  readonly shape: GlassShape
  /** Shared frame scheduler (one rAF loop for every animating surface). */
  readonly scheduler: Scheduler
  /** Spring tuning for the warp glide. Default: snappy, slight overshoot. */
  readonly params?: SpringParams
  /** Resting displacement scale (the engine token value). Default 44. */
  readonly restScale?: number
  /** Declared backdrop volatility (§04). Default `"low"`. */
  readonly backdrop?: BackdropType
  /** Governor signals override — tests inject; live callers omit (§04). */
  readonly signals?: GovernorSignals
  /** Edge-attenuation for the cloned lens map. Default 0.7 (iOS token). */
  readonly edgeAttenuation?: number
}

/** A running per-surface warp driver. */
export interface WarpController {
  /**
   * Spring the displacement scale toward `scale`. Pass a value above the
   * rest scale to inflate (press), the rest scale to relax (release).
   */
  setTarget(scale: number): void
  /** Tear down: restore the shared filter, remove the private one. */
  stop(): void
}

/** Liquid-feel default: fast approach with a visible but small overshoot. */
const DEFAULT_PARAMS: SpringParams = { stiffness: 320, damping: 24, mass: 1 }

const SVG_NS = "http://www.w3.org/2000/svg"

let warpIdCounter = 0

/**
 * Per-surface backdrop-warp animator (§04, LQ-514) — the Chrome track of
 * the fluid behaviour. The shared shape × perf filters are static by design
 * (one graph, many surfaces — §04); animating one of them would warp every
 * surface at once. So an interacting surface gets a *private* filter: the
 * controller clones the surface's shape lens into the shared host, overrides
 * the surface's `--lq-glass-filter` custom property to route to it (the
 * `glass.css` backdrop-filter chain picks the override up — blur and saturate
 * stay intact), and spring-animates the `feDisplacementMap` scale on the
 * shared frame loop. Straight lines behind the glass bow harder on press and
 * relax on release; the browser re-samples the live backdrop each frame — no
 * capture (D1), no GPU pass (D2).
 *
 * When the spring settles back at the rest scale the override is removed
 * (back to the static shared filter — render mode `idle`) and the controller
 * leaves the frame loop, so a page at rest schedules nothing. Under an
 * `idle` render mode (§04: `static` backdrop, or any §04 governor
 * signal) `setTarget` is a no-op: the static frame stands, per
 * reduced-motion's "freeze both tracks" contract.
 *
 * Framework-neutral (§20): plain DOM + the motion scheduler; the React
 * binding is a thin effect in the consuming component.
 *
 * Safari/Firefox no-op the url() filter entirely (§04), so the controller
 * is inert there by construction — the liquid lens carries the interaction
 * motion instead.
 */
export function createWarpController(options: WarpControllerOptions): WarpController {
  const el = options.el
  const params = options.params ?? DEFAULT_PARAMS
  /* v8 ignore next -- restScale default; every unit test passes an explicit restScale to keep the spring deterministic, so the `?? 44` fallback is never taken under test */
  const restScale = options.restScale ?? 44
  const backdrop = options.backdrop ?? "low"
  /* v8 ignore next -- signals default; tests inject GovernorSignals for determinism, so the live readGovernorSignals() fallback is exercised only in a browser */
  const signals = options.signals ?? readGovernorSignals()
  const mode = deriveRenderMode(backdrop, signals)

  let target = restScale
  let state: SpringState = { value: restScale, velocity: 0 }
  let unsubscribe: (() => void) | null = null
  let filterEl: SVGFilterElement | null = null
  let dispEl: SVGElement | null = null
  const id = `lq-glass-warp-${++warpIdCounter}`

  const ensurePrivateFilter = (): void => {
    if (filterEl !== null) return
    const host = document.querySelector(`${FILTER_HOST_SELECTOR} defs`) ?? document.querySelector(FILTER_HOST_SELECTOR)
    const filter = document.createElementNS(SVG_NS, "filter")
    filter.setAttribute("id", id)
    filter.setAttribute("color-interpolation-filters", "sRGB")
    const lens = document.createElementNS(SVG_NS, "feImage")
    lens.setAttribute("href", shapeLensMapUri(options.shape, options.edgeAttenuation ?? 0.7))
    lens.setAttribute("preserveAspectRatio", "none")
    lens.setAttribute("result", "lq-glass-lens")
    const disp = document.createElementNS(SVG_NS, "feDisplacementMap")
    disp.setAttribute("in", "SourceGraphic")
    disp.setAttribute("in2", "lq-glass-lens")
    disp.setAttribute("scale", String(state.value))
    disp.setAttribute("xChannelSelector", "R")
    disp.setAttribute("yChannelSelector", "G")
    filter.appendChild(lens)
    filter.appendChild(disp)
    if (host !== null) {
      host.appendChild(filter)
    } else {
      // No shared host yet (warp before first paint): carry our own hidden svg.
      const svg = document.createElementNS(SVG_NS, "svg")
      svg.setAttribute("aria-hidden", "true")
      svg.setAttribute("class", "lq-glass-filter-host")
      svg.appendChild(filter)
      document.body.appendChild(svg)
    }
    filterEl = filter
    dispEl = disp
  }

  const restore = (): void => {
    el.style.removeProperty("--lq-glass-filter")
  }

  const frame = (dt: number): void => {
    state = stepSpring(state, target, dt, params)
    dispEl?.setAttribute("scale", state.value.toFixed(2))
    if (isSettled(state, target, 0.05)) {
      state = { value: target, velocity: 0 }
      dispEl?.setAttribute("scale", String(target))
      if (target === restScale) restore()
      unsubscribe?.()
      unsubscribe = null
    }
  }

  return {
    setTarget(scale: number): void {
      // Idle mode (§04/§04): the static frame stands — no private filter,
      // no loop. Reduced-motion's "freeze both tracks" lands here.
      if (mode === "idle") return
      target = scale
      ensurePrivateFilter()
      el.style.setProperty("--lq-glass-filter", `url(#${id})`)
      if (unsubscribe === null) {
        unsubscribe = options.scheduler.subscribe(frame)
      }
    },
    stop(): void {
      unsubscribe?.()
      unsubscribe = null
      restore()
      // Capture the host our filter lived in BEFORE detaching it, then drop that
      // host only if it is an emptied self-carried carrier — a bare
      // `svg.lq-glass-filter-host` with the filter as a DIRECT child. The official
      // shared host nests filters in `<defs>` (so `filterEl.parentElement` is the
      // defs, not the svg) and is left intact; we never remove an arbitrary
      // `:empty` match elsewhere, nor leave our own carrier behind (A10).
      const host = filterEl?.parentElement
      filterEl?.parentElement?.removeChild(filterEl)
      if (
        host instanceof SVGSVGElement &&
        host.classList.contains("lq-glass-filter-host") &&
        host.childElementCount === 0
      ) {
        host.parentElement?.removeChild(host)
      }
      filterEl = null
      dispEl = null
    },
  }
}
