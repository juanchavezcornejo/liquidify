import { type ReactElement, useEffect, useRef } from "react"
import type { GlassCapabilities, GlassTier } from "../../types"
import {
  DEFAULT_ENGINE_TOKENS,
  ENGINE_TOKENS_BY_PLATFORM,
  type EngineTokenPlatform,
} from "../generated/engine-tokens.generated"
import type { GlassMaterial } from "../l1-svg-filter"
import { decideL4Render } from "./fallback"
import { buildRefractionFragmentShader, buildVertexShader, type RefractionShaderOptions } from "./shaders"

/**
 * L4 cinematic refraction canvas — paints the WebGL refraction shader over a
 * backdrop texture so the lens warp renders in **both** Chromium and Safari
 * (unlike the L1 SVG-filter path, which Safari does not paint). Mounts only when
 * {@link decideL4Render} says the negotiated tier is cinematic and the device
 * reports WebGL; otherwise renders nothing and lets the L1–L3 CSS stack show.
 *
 * Per ADR-0010 every raw `gl.*` call lives inside a `v8 ignore` region and is
 * verified by the `panels-matrix` Playwright e2e (both browser projects); the
 * unit-testable seams are the fall-back null returns and the `data-l4-ready`
 * stamp, which signals the e2e that the first frame has painted so a screenshot
 * never captures a blank canvas.
 */
export interface L4CanvasProps {
  /** Negotiated tier from {@link useGlass}; the canvas only paints `cinematic`. */
  readonly tier: GlassTier
  /** Device capabilities (already probed by {@link useGlass}); absent = no WebGL. */
  readonly capabilities?: GlassCapabilities
  /** Backing store width in device pixels. Default 512. */
  readonly width?: number
  /** Backing store height in device pixels. Default 512. */
  readonly height?: number
  /** Platform whose engine tokens seed the shader uniforms. Default macОS. */
  readonly platform?: EngineTokenPlatform
  /** Base material, selecting the per-material displacement multiplier so the L4
   *  lens strength matches L1 (clear lenses harder than regular). Default regular. */
  readonly material?: GlassMaterial
  /** Scripted light pose `[x, y]` (-1..1), overrides the resting token light —
   *  the deterministic stand-in for pointer / device-tilt motion in captures. */
  readonly light?: readonly [number, number]
  /** Backdrop texture provider; the panels page supplies the active background. */
  readonly source?: () => TexImageSource | null
  /** Compile-time shader options (squircle exponent, chromatic taps, precision). */
  readonly shaderOptions?: RefractionShaderOptions
}

/**
 * L4-only displacement dampening (LQ-513). The `displacement-scale` token is
 * shared with L1, where the SVG displacement is edge-masked + additively merged
 * so it reads as a gentle rim bow. The L4 fragment shader applies displacement
 * far more directly, so the same magnitude warps the whole pane into funhouse
 * chaos. This factor scales L4 down so the lens reads as Apple's subtle bend,
 * matching the L1 look across the cross-browser refraction path. Pure rendering
 * scalar (no ADR-0003 unit obligation), tuned by eye against `__screenshots__/`.
 *
 * Distortion is a single source of truth (LQ-523): every material uses this one
 * scale — materials differ only in frost (blur + tint), never in lensing.
 *
 * Why so small: the shader computes `disp = scale * bow / uResolution`
 * component-wise, and the panels are only ~64 device-pixels tall, so the raw
 * scale-44 token (tuned for the older ~150-tall panes) yields ~0.69 of a UV at
 * the short edge — a funhouse warp. ~0.08 brings the rim bow back to a
 * few-percent UV: a gentle lens.
 *
 * LQ-517 re-grade: with the platform now actually rendering iOS (displacement
 * token 44, not the macOS 20 that the decorator bug silently used), 0.08 read as
 * a funhouse warp on the diagonal-stripe backdrop vs Apple's near-straight bend.
 * Halved to 0.04 so the pane bows only a few percent at the rim like the L1
 * (l4-off) path already does — the cross-browser refraction now matches Apple's
 * subtlety instead of overshooting it.
 */
const L4_DISPLACEMENT_FACTOR = 0.04

/* v8 ignore start -- ADR-0010: raw WebGL glue, covered by panels-matrix e2e. */
interface GLProgram {
  readonly gl: WebGLRenderingContext
  readonly program: WebGLProgram
  readonly buffer: WebGLBuffer | null
  readonly aPosition: number
  readonly texture: WebGLTexture | null
}

// One compiled program / quad buffer / source texture per canvas, so the live
// motion loop (uLight changing every frame) only updates a uniform and redraws
// — no per-frame shader recompile, no resource leak across the rAF loop.
const PROGRAM_CACHE = new WeakMap<HTMLCanvasElement, GLProgram>()

function acquireProgram(canvas: HTMLCanvasElement, props: L4CanvasProps): GLProgram | null {
  const cached = PROGRAM_CACHE.get(canvas)
  if (cached !== undefined) return cached

  const gl = (canvas.getContext("webgl2") ?? canvas.getContext("webgl")) as WebGLRenderingContext | null
  if (gl === null) return null

  const compile = (type: number, src: string): WebGLShader | null => {
    const shader = gl.createShader(type)
    if (shader === null) return null
    gl.shaderSource(shader, src)
    gl.compileShader(shader)
    return shader
  }

  const program = gl.createProgram()
  if (program === null) return null
  const vertex = compile(gl.VERTEX_SHADER, buildVertexShader())
  const fragment = compile(gl.FRAGMENT_SHADER, buildRefractionFragmentShader(props.shaderOptions))
  if (vertex === null || fragment === null) return null
  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  gl.linkProgram(program)

  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  const aPosition = gl.getAttribLocation(program, "aPosition")

  // The backdrop source is static per background; upload it once at acquisition.
  const texel = props.source?.()
  let texture: WebGLTexture | null = null
  if (texel != null) {
    texture = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, texel)
  }

  const acquired: GLProgram = { gl, program, buffer, aPosition, texture }
  PROGRAM_CACHE.set(canvas, acquired)
  return acquired
}

function paintRefraction(canvas: HTMLCanvasElement | null, props: L4CanvasProps): void {
  if (canvas === null) return
  const ctx = acquireProgram(canvas, props)
  if (ctx === null) return
  const { gl, program, buffer, aPosition, texture } = ctx

  const tokens = ENGINE_TOKENS_BY_PLATFORM[props.platform ?? "macos"] ?? DEFAULT_ENGINE_TOKENS

  // biome-ignore lint/correctness/useHookAtTopLevel: gl.useProgram is a WebGL call, not a React hook.
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.enableVertexAttribArray(aPosition)
  gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, 0, 0)

  const u = (name: string) => gl.getUniformLocation(program, name)
  const [lightX, lightY] = props.light ?? [tokens.lightX, tokens.lightY]
  gl.uniform2f(u("uResolution"), canvas.width, canvas.height)
  // Distortion is a single source of truth (LQ-523): L4 shares the exact warp
  // strength with the L1 SVG filter (the platform `displacementScale` token),
  // damped by L4_DISPLACEMENT_FACTOR for the shader's more direct displacement.
  // Materials differ only in frost, never in lensing, so there is no per-material
  // scale here.
  gl.uniform1f(u("uDisplacementScale"), tokens.displacementScale * L4_DISPLACEMENT_FACTOR)
  gl.uniform1f(u("uEdgeAttenuation"), tokens.edgeAttenuationRadius)
  gl.uniform1f(u("uChromaticOffset"), tokens.chromaticOffset)
  gl.uniform1f(u("uFresnelPower"), tokens.fresnelPower)
  gl.uniform1f(u("uSpecularIntensity"), tokens.specularIntensity)
  gl.uniform2f(u("uLight"), lightX, lightY)
  gl.uniform1f(u("uRadius"), Math.min(canvas.width, canvas.height) * 0.5)

  if (texture !== null) {
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.uniform1i(u("uSource"), 0)
  }

  gl.viewport(0, 0, canvas.width, canvas.height)
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  canvas.setAttribute("data-l4-ready", "true")
}
/* v8 ignore stop */

export function L4Canvas(props: L4CanvasProps): ReactElement | null {
  const ref = useRef<HTMLCanvasElement>(null)
  const decision = decideL4Render({
    tier: props.tier,
    capabilities: props.capabilities ?? {},
    ssr: typeof document === "undefined",
  })
  useEffect(() => {
    if (decision !== "l4") return
    paintRefraction(ref.current, props)
  })

  if (decision === "fallback") return null

  return (
    <canvas
      ref={ref}
      data-l4-canvas=""
      width={props.width ?? 512}
      height={props.height ?? 512}
      className="lq-glass-l4"
    />
  )
}
