import { isSettled, type Scheduler, type SpringParams, type SpringState, stepSpring } from "@liquidify/motion"
import type { BackdropType } from "./Backdrop"
import type { GovernorSignals } from "./perf-governor"
import { readGovernorSignals } from "./perf-governor"
import { deriveRenderMode } from "./render-mode"
import type { GlassShape } from "./shape"
import { createWarpController, type WarpController } from "./warp-controller"

/** Options for {@link createLiquidLens}. */
export interface LiquidLensOptions {
  /** The glass surface element to morph. */
  readonly el: HTMLElement
  /** Silhouette for the coupled backdrop warp (§04). */
  readonly shape: GlassShape
  /** Shared frame scheduler (one rAF loop for every animating surface). */
  readonly scheduler: Scheduler
  /**
   * Rest⇄lens morph spring (`--lq-lens-progress`). Default tuned to the
   * ~280 ms grow/settle measured in `videos/slider.mov`.
   */
  readonly progressParams?: SpringParams
  /**
   * Travel spring (`--lq-lens-x`). Default deliberately underdamped — the
   * segmented indicator in `videos/switch.mov` lands ~8% past the target and
   * pulls back.
   */
  readonly positionParams?: SpringParams
  /**
   * Pointer-follow spring (`moveTo` with `follow: true`). Default stiff and
   * critically damped: it smooths the steps between pointer samples without
   * lagging or overshooting — a drag must read fluid, never rough.
   */
  readonly followParams?: SpringParams
  /** Warp displacement at rest (engine token). Default 44. */
  readonly restScale?: number
  /** Warp displacement at full lens (`progress = 1`). Default 120. */
  readonly peakScale?: number
  /**
   * Travel speed (px/s) at which a slide reads as fully glass. The lens
   * progress is floored at `|velocity| / travelBoostRef` while moving, so a
   * `moveTo` turns the surface to glass mid-slide without an explicit
   * `grab()` (switch.mov). Default 700.
   */
  readonly travelBoostRef?: number
  /** Travel speed (px/s) at which the stretch saturates. Default 2400. */
  readonly stretchRef?: number
  /** Stretch at saturation (`--lq-lens-stretch` peak). Default 1.2. */
  readonly stretchMax?: number
  /** Declared backdrop volatility (§04). Default `"low"`. */
  readonly backdrop?: BackdropType
  /** Governor signals override — tests inject; live callers omit (§04). */
  readonly signals?: GovernorSignals
  /** Edge-attenuation for the coupled warp's lens map. Default 0.7. */
  readonly edgeAttenuation?: number
}

/** A running liquid-lens morph driver. */
export interface LiquidLens {
  /** Spring the lens progress to 1 — rest → glass (press, open). */
  grab(): void
  /** Spring the lens progress back to 0 — glass → rest (release, close). */
  release(): void
  /**
   * Spring `--lq-lens-x` toward `x` (px). While the travel is fast the lens
   * progress is floored by the velocity (auto-glass mid-slide) and
   * `--lq-lens-stretch` rises with it. `follow: true` swaps in the stiff
   * critically-damped follow spring (pointer-follow during a drag — smooth,
   * no overshoot); `immediate: true` snaps without entering the frame loop
   * (seeding an initial position).
   */
  moveTo(x: number, options?: { readonly immediate?: boolean; readonly follow?: boolean }): void
  /** Tear down: remove the custom properties and the coupled warp. */
  stop(): void
}

/** slider.mov grow/settle: fast approach, just-visible overshoot, ~280 ms. */
const DEFAULT_PROGRESS: SpringParams = { stiffness: 380, damping: 26, mass: 1 }
/** switch.mov slide: ~320 ms travel landing ~8% past the target. */
const DEFAULT_POSITION: SpringParams = { stiffness: 260, damping: 20, mass: 1 }
/** Pointer follow: stiff, critically damped (2√k) — fluid, no overshoot. */
const DEFAULT_FOLLOW: SpringParams = { stiffness: 900, damping: 60, mass: 1 }

const PROGRESS_EPSILON = 0.005
const POSITION_EPSILON = 0.3

/**
 * Liquid-lens controller (§04) — the one morph driver behind every
 * flagship behaviour in `videos/`. Two spring channels are written to the
 * surface as custom properties; the component maps them to its own geometry
 * in CSS and never animates layout from JS:
 *
 * - `--lq-lens-progress` (0..1) — how far the surface is from its opaque
 *   rest state into its glass-lens state. `grab()`/`release()` drive it
 *   (slider thumb growing into the magnifier, toggle thumb flooding the
 *   track, dropdown panel blooming + content sharpening).
 * - `--lq-lens-x` (px) + `--lq-lens-stretch` (1..) — spring travel with
 *   velocity-coupled stretch (segmented indicator gliding between segments,
 *   toggle thumb crossing the track). A fast slide floors the progress at
 *   `|velocity| / travelBoostRef`, so the surface turns to glass mid-flight
 *   and settles back opaque on landing — no explicit grab needed.
 *
 * The backdrop warp (Chrome track, §04) is coupled to the effective
 * progress: displacement springs between `restScale` and `peakScale` through
 * a private per-surface filter. Under an `idle` render mode (§04 `static`
 * backdrop or any §04 governor signal) every channel snaps instantly and
 * nothing enters the frame loop — reduced motion freezes both tracks.
 *
 * Framework-neutral (§20): plain DOM + the motion scheduler; the React
 * binding is `useLiquidLens`.
 */
export function createLiquidLens(options: LiquidLensOptions): LiquidLens {
  const el = options.el
  const progressParams = options.progressParams ?? DEFAULT_PROGRESS
  const positionParams = options.positionParams ?? DEFAULT_POSITION
  const followParams = options.followParams ?? DEFAULT_FOLLOW
  const restScale = options.restScale ?? 44
  const peakScale = options.peakScale ?? 120
  const travelBoostRef = options.travelBoostRef ?? 700
  const stretchRef = options.stretchRef ?? 2400
  const stretchMax = options.stretchMax ?? 1.2
  const backdrop = options.backdrop ?? "low"
  const signals = options.signals ?? readGovernorSignals()
  const mode = deriveRenderMode(backdrop, signals)

  let progress: SpringState = { value: 0, velocity: 0 }
  let progressTarget = 0
  let position: SpringState = { value: 0, velocity: 0 }
  let positionTarget = 0
  let positionStarted = false
  let following = false
  let unsubscribe: (() => void) | null = null
  let warp: WarpController | null = null

  const ensureWarp = (): WarpController => {
    warp ??= createWarpController({
      el,
      shape: options.shape,
      scheduler: options.scheduler,
      restScale,
      backdrop,
      signals,
      edgeAttenuation: options.edgeAttenuation,
    })
    return warp
  }

  const write = (effective: number, x: number, stretch: number): void => {
    el.style.setProperty("--lq-lens-progress", effective.toFixed(3))
    el.style.setProperty("--lq-lens-x", `${x.toFixed(2)}px`)
    el.style.setProperty("--lq-lens-stretch", stretch.toFixed(3))
    el.dataset.lqLens = effective > 0 ? "live" : "rest"
  }

  const frame = (dt: number): void => {
    progress = stepSpring(progress, progressTarget, dt, progressParams)
    if (positionStarted) position = stepSpring(position, positionTarget, dt, following ? followParams : positionParams)

    const progressSettled = isSettled(progress, progressTarget, PROGRESS_EPSILON)
    const positionSettled = !positionStarted || isSettled(position, positionTarget, POSITION_EPSILON)

    if (progressSettled && positionSettled) {
      progress = { value: progressTarget, velocity: 0 }
      position = { value: positionTarget, velocity: 0 }
      write(progressTarget, positionTarget, 1)
      ensureWarp().setTarget(restScale + progressTarget * (peakScale - restScale))
      unsubscribe?.()
      unsubscribe = null
      return
    }

    const speed = Math.abs(position.velocity)
    const boost = Math.min(speed / travelBoostRef, 1)
    const effective = Math.max(Math.min(Math.max(progress.value, 0), 1.2), boost)
    const stretch = 1 + Math.min(speed / stretchRef, 1) * (stretchMax - 1)
    // Publish a clamped [0,1] progress: the underdamped spring can overshoot past
    // 1, which would drive the coat opacity `1 - progress` negative — a transparent
    // flash. Stretch is a separate channel, so no >1 headroom is needed (A10).
    const published = Math.min(Math.max(effective, 0), 1)
    write(published, position.value, stretch)
    ensureWarp().setTarget(restScale + published * (peakScale - restScale))
  }

  const ensureLoop = (): void => {
    unsubscribe ??= options.scheduler.subscribe(frame)
  }

  return {
    grab(): void {
      progressTarget = 1
      if (mode === "idle") {
        // Reduced motion / static backdrop: snap the final frame, no loop,
        // no warp (both tracks freeze, §04).
        progress = { value: 1, velocity: 0 }
        write(1, position.value, 1)
        return
      }
      el.dataset.lqLens = "live"
      ensureLoop()
    },
    release(): void {
      progressTarget = 0
      if (mode === "idle") {
        progress = { value: 0, velocity: 0 }
        write(0, position.value, 1)
        return
      }
      ensureLoop()
    },
    moveTo(x: number, moveOptions?: { readonly immediate?: boolean; readonly follow?: boolean }): void {
      positionTarget = x
      if (mode === "idle" || moveOptions?.immediate === true) {
        position = { value: x, velocity: 0 }
        positionStarted = false
        following = false
        el.style.setProperty("--lq-lens-x", `${x.toFixed(2)}px`)
        el.style.setProperty("--lq-lens-stretch", "1")
        return
      }
      positionStarted = true
      following = moveOptions?.follow === true
      ensureLoop()
    },
    stop(): void {
      unsubscribe?.()
      unsubscribe = null
      el.style.removeProperty("--lq-lens-progress")
      el.style.removeProperty("--lq-lens-x")
      el.style.removeProperty("--lq-lens-stretch")
      delete el.dataset.lqLens
      warp?.stop()
      warp = null
    },
  }
}
