import { describe, expect, it } from "vitest"
import { useGlass } from "./index"

describe("useGlass tier negotiation", () => {
  it("defaults to the standard L1–L3 tier", () => {
    expect(useGlass()).toBe("standard")
  })

  it("upgrades to cinematic only when opted in and WebGL is available", () => {
    expect(useGlass({ cinematic: true, capabilities: { webgl: true } })).toBe("cinematic")
  })

  it("falls back to standard when WebGL is unavailable", () => {
    expect(useGlass({ cinematic: true, capabilities: { webgl: false } })).toBe("standard")
  })

  it("stays standard when the consumer does not opt in", () => {
    expect(useGlass({ cinematic: false, capabilities: { webgl: true } })).toBe("standard")
  })
})
