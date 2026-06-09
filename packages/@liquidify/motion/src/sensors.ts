/**
 * A11y-gated sensor adapters (ADR-0008 §4, ADR-0009).
 *
 * The pointer / device-orientation sources only *retarget* an already-painted
 * highlight — no sensor is ever required for the surface to render. Reduced-motion
 * is authoritative (the binders are simply never called) and pointer motion binds
 * only on a fine pointer. The pure mapping functions normalise raw input to a
 * `[-1, 1]` light vector matching the engine's `light-x`/`light-y` tokens; the
 * thin event binders are the impure edge, exercised here via dispatched events.
 */
export type LightVector = readonly [number, number]

const clamp = (n: number, lo = -1, hi = 1): number => Math.min(hi, Math.max(lo, n))

/** Normalise a pointer position within `rect` to a `[-1, 1]` light vector. */
export function pointerToLight(rect: DOMRect, clientX: number, clientY: number): LightVector {
  const x = ((clientX - rect.left) / rect.width) * 2 - 1
  const y = ((clientY - rect.top) / rect.height) * 2 - 1
  return [clamp(x), clamp(y)]
}

/**
 * Normalise device orientation to a `[-1, 1]` light vector: `gamma` (left-right
 * tilt) drives x, `beta` (front-back tilt) drives y, each scaled by `maxTiltDeg`.
 * Null axes (unreported by the device) read as level.
 */
export function orientationToLight(beta: number | null, gamma: number | null, maxTiltDeg = 30): LightVector {
  return [clamp((gamma ?? 0) / maxTiltDeg), clamp((beta ?? 0) / maxTiltDeg)]
}

/** Whether to bind pointer motion: allowed by reduced-motion AND a fine pointer. */
export function shouldBindPointerMotion(env: { reducedMotion: boolean; pointerFine: boolean }): boolean {
  return !env.reducedMotion && env.pointerFine
}

/**
 * Bind `pointermove` on `el`, reporting the normalised light vector. Returns an
 * unbind fn. Callers gate this behind {@link shouldBindPointerMotion}.
 */
export function bindPointer(el: HTMLElement, onLight: (light: LightVector) => void): () => void {
  const handler = (event: Event): void => {
    const e = event as MouseEvent
    onLight(pointerToLight(el.getBoundingClientRect(), e.clientX, e.clientY))
  }
  el.addEventListener("pointermove", handler)
  return () => el.removeEventListener("pointermove", handler)
}

/**
 * Bind `deviceorientation` on `window`, reporting the normalised light vector.
 * Returns an unbind fn. Callers gate this behind reduced-motion and the iOS
 * `requestPermission()` grant (ADR-0009 §2).
 */
export function bindOrientation(onLight: (light: LightVector) => void, maxTiltDeg = 30): () => void {
  const handler = (event: Event): void => {
    const e = event as DeviceOrientationEvent
    onLight(orientationToLight(e.beta, e.gamma, maxTiltDeg))
  }
  window.addEventListener("deviceorientation", handler)
  return () => window.removeEventListener("deviceorientation", handler)
}
