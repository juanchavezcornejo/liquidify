import type { GlassLayer, LayerStyle } from "../types"

/**
 * L4 — live refraction (opt-in, cinematic tier). A WebGL fragment shader
 * renders real-time refraction when the device supports it and the consumer
 * opts in; it is not SSR-safe and falls back silently to L1–L3. The shader
 * pipeline is deferred behind the v0.1 feature flag (ADR-0004), so this
 * layer contributes no custom properties yet.
 */
export const l4Cinematic: GlassLayer = {
  id: "l4-cinematic",
  level: 4,
  tier: "cinematic",
  ssrSafe: false,
  vars(): LayerStyle {
    return {}
  },
}
