import { describe, expect, it } from "vitest"
import { negotiateTier } from "./tier-negotiation"

describe("negotiateTier", () => {
  it("upgrades to cinematic only when opted in and WebGL is present", () => {
    expect(negotiateTier({ cinematic: true, capabilities: { webgl: true } })).toBe("cinematic")
  })

  it("stays standard when opted in but WebGL is absent", () => {
    expect(negotiateTier({ cinematic: true, capabilities: { webgl: false } })).toBe("standard")
  })

  it("stays standard when WebGL is present but the consumer did not opt in", () => {
    expect(negotiateTier({ cinematic: false, capabilities: { webgl: true } })).toBe("standard")
  })

  it("stays standard when neither opted in nor WebGL-capable", () => {
    expect(negotiateTier({ cinematic: false, capabilities: { webgl: false } })).toBe("standard")
  })

  it("treats missing webgl capability as unsupported (SSR default)", () => {
    expect(negotiateTier({ cinematic: true, capabilities: {} })).toBe("standard")
  })
})
