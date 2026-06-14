import type { BackdropType } from "./Backdrop"

/**
 * The render-cost ladder (§04). Each step is cheaper than the last:
 *
 * - `animated` — live backdrop warp (most expensive).
 * - `static`   — paint once, no animation loop.
 * - `frosted`  — heavy blur, no warp (the accessible/cheap material tier).
 * - `solid`    — opaque fallback, no backdrop-filter at all (cheapest).
 *
 * Downgrades only ever move *toward* `solid`; the governor never upgrades a
 * surface above the mode its `<Backdrop type>` already asked for.
 */
export const RENDER_LADDER = ["animated", "static", "frosted", "solid"] as const
export type RenderMode = (typeof RENDER_LADDER)[number]

/**
 * Environment signals the governor reads (§04). All are "more constrained =
 * downgrade further". Injected as a plain object so {@link resolveRenderMode}
 * stays a pure, SSR-safe, unit-testable function.
 */
export interface GovernorSignals {
  /** `prefers-reduced-motion: reduce` — freeze animation. */
  readonly reducedMotion: boolean
  /** `prefers-reduced-transparency: reduce` — demote to frosted. */
  readonly reducedTransparency: boolean
  /** `navigator.connection.saveData` — drop the animation loop. */
  readonly saveData: boolean
  /** `navigator.deviceMemory` (GiB). Low memory downgrades. */
  readonly deviceMemory: number
  /** Count of live (animating) glass surfaces in view. Many = downgrade. */
  readonly liveSurfaceCount: number
}

/** Memory at/below this (GiB) is treated as low-end (§04). */
const LOW_MEMORY_GIB = 1
/**
 * Animated-surface budget (§04/§18, LQ-528). Beyond this many live
 * (animating) glass surfaces in view the governor freezes animation to static,
 * so a page of glass holds frame budget instead of melting down — the
 * "janks at 50 instances = demo, not library" exit gate. Kept below the
 * 50-surface danger line so 50 concurrent surfaces never stay animated.
 */
export const MAX_LIVE_SURFACES = 48

function clampIndex(i: number): number {
  return Math.max(0, Math.min(RENDER_LADDER.length - 1, i))
}

/**
 * Resolve the effective render mode for a surface from its declared backdrop
 * volatility and the environment signals (§04). The starting rung is the
 * volatility (`high` → animated, `low` → static, `static` → static); each
 * active signal proposes a *floor*, and the result is the lowest (most
 * downgraded) of the start and every floor — so stacked signals compose to
 * the strongest downgrade and the function is monotonic toward `solid`.
 *
 * Pure: no DOM reads. Pass {@link readGovernorSignals}() for the live values.
 */
export function resolveRenderMode(backdrop: BackdropType, signals: GovernorSignals): RenderMode {
  const idx = (mode: RenderMode): number => RENDER_LADDER.indexOf(mode)

  // Starting rung from the declared volatility.
  let floor = backdrop === "high" ? idx("animated") : idx("static")

  // Each constraint proposes a minimum rung; take the deepest downgrade.
  const propose = (mode: RenderMode): void => {
    floor = Math.max(floor, idx(mode))
  }

  if (signals.reducedMotion) propose("static")
  if (signals.saveData) propose("static")
  if (signals.liveSurfaceCount > MAX_LIVE_SURFACES) propose("static")
  if (signals.deviceMemory <= LOW_MEMORY_GIB) propose("frosted")
  if (signals.reducedTransparency) propose("frosted")

  // clampIndex keeps the lookup in range, so the rung is always defined; the
  // `?? "solid"` is an unreachable guard for noUncheckedIndexedAccess.
  /* v8 ignore next -- noUncheckedIndexedAccess type-narrowing guard; clampIndex bounds the index into RENDER_LADDER so the lookup is never undefined and the "solid" fallback is unreachable at runtime */
  return RENDER_LADDER[clampIndex(floor)] ?? "solid"
}

const mq = (query: string): boolean =>
  typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(query).matches

/**
 * Read the live §04 signals from the platform. SSR-safe: with no `window`
 * it returns an unconstrained set, so the server renders the authored mode and
 * the client governs after hydration. `liveSurfaceCount` defaults to 1 (the
 * caller that tracks a surface registry passes the real count).
 */
export function readGovernorSignals(liveSurfaceCount = 1): GovernorSignals {
  /* v8 ignore next 7 -- live navigator probe (deviceMemory/connection.saveData); tests drive resolveRenderMode with injected GovernorSignals instead of reading the real navigator, so this branch is exercised only in a browser */
  const nav =
    typeof navigator !== "undefined"
      ? (navigator as Navigator & {
          deviceMemory?: number
          connection?: { saveData?: boolean }
        })
      : undefined
  return {
    reducedMotion: mq("(prefers-reduced-motion: reduce)"),
    reducedTransparency: mq("(prefers-reduced-transparency: reduce)"),
    saveData: nav?.connection?.saveData === true,
    deviceMemory: typeof nav?.deviceMemory === "number" ? nav.deviceMemory : 8,
    liveSurfaceCount,
  }
}
