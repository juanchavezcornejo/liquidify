import type { GlassTier } from "./types"

/** Device capabilities relevant to tier negotiation. */
export interface GlassCapabilities {
  /** Whether the runtime can compile and run the L4 WebGL shader. */
  readonly webgl?: boolean
}

/** Options accepted by {@link useGlass}. */
export interface UseGlassOptions {
  /** Consumer opt-in to the cinematic (L4) tier. */
  readonly cinematic?: boolean
  /** Detected device capabilities; absent on the server. */
  readonly capabilities?: GlassCapabilities
}

/**
 * Negotiate the glass rendering tier. Returns `"cinematic"` only when the
 * consumer opts in *and* the device reports WebGL support; otherwise the
 * SSR-safe `"standard"` tier (L1–L3). Pure and SSR-safe — capability
 * detection is injected via {@link UseGlassOptions.capabilities} so the same
 * call resolves identically on server and client.
 */
export function useGlass(options: UseGlassOptions = {}): GlassTier {
  const { cinematic = false, capabilities } = options
  return cinematic && capabilities?.webgl === true ? "cinematic" : "standard"
}
