import { describe, expect, it } from "vitest"
import { decideL4Render } from "./fallback"

/**
 * ADR-0010: the L4 render-vs-fallback decision is pure so it is exhaustively
 * unit-testable. The canvas paints WebGL refraction only when the negotiated
 * tier is cinematic, the device reports WebGL, and we are not server-rendering;
 * every other combination silently falls back to the L1–L3 CSS stack.
 */
describe("decideL4Render", () => {
  it("renders L4 when cinematic + webgl + client", () => {
    expect(decideL4Render({ tier: "cinematic", capabilities: { webgl: true }, ssr: false })).toBe("l4")
  })

  it("falls back when the tier is standard", () => {
    expect(decideL4Render({ tier: "standard", capabilities: { webgl: true }, ssr: false })).toBe("fallback")
  })

  it("falls back when WebGL is unavailable", () => {
    expect(decideL4Render({ tier: "cinematic", capabilities: { webgl: false }, ssr: false })).toBe("fallback")
  })

  it("falls back when WebGL capability is absent", () => {
    expect(decideL4Render({ tier: "cinematic", capabilities: {}, ssr: false })).toBe("fallback")
  })

  it("falls back during SSR even when otherwise eligible", () => {
    expect(decideL4Render({ tier: "cinematic", capabilities: { webgl: true }, ssr: true })).toBe("fallback")
  })

  it("treats omitted ssr as client-side", () => {
    expect(decideL4Render({ tier: "cinematic", capabilities: { webgl: true } })).toBe("l4")
  })
})
