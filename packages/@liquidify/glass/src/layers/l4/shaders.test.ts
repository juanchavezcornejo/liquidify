import { describe, expect, it } from "vitest"
import { buildRefractionFragmentShader, buildVertexShader } from "./shaders"

/**
 * ADR-0010: the L4 shaders are pure string builders so the GLSL is unit-testable
 * without a GPU. These tests assert the emitted source carries the uniforms the
 * L4Canvas plumbs and that compile-time options (squircle exponent, chromatic
 * tap count, precision) are baked into the source.
 */
describe("buildVertexShader", () => {
  it("declares a position attribute and forwards a uv varying", () => {
    const src = buildVertexShader()
    expect(src).toContain("attribute vec2 aPosition")
    expect(src).toContain("varying vec2 vUv")
    expect(src).toContain("gl_Position")
  })

  it("uses highp float for cross-browser (Safari) parity", () => {
    expect(buildVertexShader()).toContain("precision highp float")
  })
})

describe("buildRefractionFragmentShader", () => {
  it("declares every runtime uniform the canvas plumbs", () => {
    const src = buildRefractionFragmentShader()
    for (const uniform of [
      "uniform sampler2D uSource",
      "uniform vec2 uResolution",
      "uniform float uDisplacementScale",
      "uniform float uEdgeAttenuation",
      "uniform float uChromaticOffset",
      "uniform float uFresnelPower",
      "uniform float uSpecularIntensity",
      "uniform vec2 uLight",
      "uniform float uRadius",
    ]) {
      expect(src).toContain(uniform)
    }
  })

  it("defaults to highp precision for Safari parity", () => {
    expect(buildRefractionFragmentShader()).toContain("precision highp float")
  })

  it("honours an explicit mediump precision option", () => {
    expect(buildRefractionFragmentShader({ precision: "mediump" })).toContain("precision mediump float")
  })

  it("bakes the squircle exponent as a float constant", () => {
    const src = buildRefractionFragmentShader({ squircleExponent: 6 })
    expect(src).toContain("6.0")
  })

  it("defaults the squircle exponent to 4", () => {
    expect(buildRefractionFragmentShader()).toContain("4.0")
  })

  it("bakes a fractional squircle exponent verbatim", () => {
    expect(buildRefractionFragmentShader({ squircleExponent: 4.5 })).toContain("4.5")
  })

  it("emits one source tap per chromatic tap (RGB split)", () => {
    const src = buildRefractionFragmentShader({ chromaticTaps: 3 })
    const taps = src.match(/texture2D\(uSource/g) ?? []
    expect(taps.length).toBe(3)
  })

  it("emits a single centred tap when chromaticTaps is 1", () => {
    const src = buildRefractionFragmentShader({ chromaticTaps: 1 })
    const taps = src.match(/texture2D\(uSource/g) ?? []
    expect(taps.length).toBe(1)
    expect(src).toContain("ca * 0.0")
  })

  it("uses the Fresnel exponent uniform in a pow() rim term", () => {
    expect(buildRefractionFragmentShader()).toContain("pow(")
    expect(buildRefractionFragmentShader()).toContain("uFresnelPower")
  })

  it("rejects a non-positive squircle exponent", () => {
    expect(() => buildRefractionFragmentShader({ squircleExponent: 0 })).toThrow(/squircle/i)
  })

  it("rejects fewer than one chromatic tap", () => {
    expect(() => buildRefractionFragmentShader({ chromaticTaps: 0 })).toThrow(/chromatic/i)
  })
})
