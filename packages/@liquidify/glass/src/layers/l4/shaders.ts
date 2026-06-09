/**
 * L4 cinematic refraction — GLSL string builders (ADR-0010).
 *
 * The shaders are emitted as strings by pure functions so the GLSL is unit-
 * testable without a GPU: tests assert the source carries the runtime uniforms
 * and that compile-time options (squircle exponent, chromatic tap count,
 * precision) are baked in. The raw `gl.*` calls that compile and run this source
 * live in {@link L4Canvas} behind a coverage carve-out.
 *
 * The fragment shader refracts a backdrop texture (`uSource`) through a squircle
 * lens: a superellipse SDF gives a flat centre that bows at the rim
 * (dim 1 refraction / dim 6 curvature), an N-tap chromatic split along the
 * refraction vector (dim 8, kept sub-pixel by `uChromaticOffset`), and a Fresnel
 * rim specular toward `uLight` (dims 3/9/11).
 *
 * GLSL ES 1.00 (`attribute`/`varying`, `texture2D`) for the widest WebGL1/2
 * reach; `precision highp float` by default so the SDF does not band on Safari.
 */

/** Compile-time options for {@link buildRefractionFragmentShader}. */
export interface RefractionShaderOptions {
  /**
   * Superellipse exponent for the squircle lens SDF. Higher = squarer corners,
   * lower = rounder. Apple's continuous corners sit around 4–5. Default 4.
   */
  readonly squircleExponent?: number
  /**
   * Number of chromatic samples of the backdrop along the refraction vector.
   * 3 = a true R/G/B split (the physical minimum). Default 3.
   */
  readonly chromaticTaps?: number
  /** GLSL float precision. `highp` (default) for Safari SDF parity. */
  readonly precision?: "highp" | "mediump"
}

/** Format a JS number as a GLSL float literal (always carries a decimal point). */
function glslFloat(n: number): string {
  return Number.isInteger(n) ? n.toFixed(1) : String(n)
}

/**
 * Fullscreen-quad vertex shader: passes clip-space positions straight through
 * and forwards a 0..1 uv to the fragment stage.
 */
export function buildVertexShader(): string {
  return `precision highp float;
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`
}

/**
 * Build the refraction fragment shader source. Pure — returns GLSL text.
 *
 * @throws if `squircleExponent <= 0` or `chromaticTaps < 1`.
 */
export function buildRefractionFragmentShader(options: RefractionShaderOptions = {}): string {
  const squircleExponent = options.squircleExponent ?? 4
  const chromaticTaps = options.chromaticTaps ?? 3
  const precision = options.precision ?? "highp"
  if (squircleExponent <= 0) {
    throw new Error(`squircle exponent must be positive, got ${squircleExponent}`)
  }
  if (chromaticTaps < 1) {
    throw new Error(`chromatic taps must be at least 1, got ${chromaticTaps}`)
  }

  const exp = glslFloat(squircleExponent)

  // One backdrop sample per chromatic tap, spread across the refraction vector
  // from -1 (blue-weighted) through 0 (green) to +1 (red-weighted).
  const taps: string[] = []
  for (let i = 0; i < chromaticTaps; i++) {
    const t = chromaticTaps === 1 ? 0 : (i / (chromaticTaps - 1)) * 2 - 1
    const lit = glslFloat(t)
    taps.push(
      `  {\n` +
        `    vec3 s = texture2D(uSource, vUv + disp + ca * ${lit}).rgb;\n` +
        `    vec3 w = chromaticWeight(${lit});\n` +
        `    refracted += s * w;\n` +
        `    wsum += (w.r + w.g + w.b) / 3.0;\n` +
        `  }`,
    )
  }

  return `precision ${precision} float;
varying vec2 vUv;
uniform sampler2D uSource;
uniform vec2 uResolution;
uniform float uDisplacementScale;
uniform float uEdgeAttenuation;
uniform float uChromaticOffset;
uniform float uFresnelPower;
uniform float uSpecularIntensity;
uniform vec2 uLight;
uniform float uRadius;

const float SQUIRCLE_EXP = ${exp};

// Signed superellipse (squircle) distance, negative inside the pane.
float squircleSDF(vec2 p, vec2 halfSize) {
  vec2 q = abs(p) / halfSize;
  float e = pow(pow(q.x, SQUIRCLE_EXP) + pow(q.y, SQUIRCLE_EXP), 1.0 / SQUIRCLE_EXP);
  return (e - 1.0) * min(halfSize.x, halfSize.y);
}

// t in [-1,1] -> +1 red, 0 green, -1 blue. Sums to a flat response over a
// symmetric tap spread, so the average stays neutral with zero offset.
vec3 chromaticWeight(float t) {
  return vec3(clamp(t, 0.0, 1.0), 1.0 - abs(t), clamp(-t, 0.0, 1.0));
}

void main() {
  vec2 frag = vUv * uResolution;
  vec2 halfSize = uResolution * 0.5;
  vec2 rel = frag - halfSize;
  float sdf = squircleSDF(rel, halfSize);
  // In-plane normal direction; epsilon avoids normalize(0) at the centre.
  vec2 grad = normalize(rel + vec2(0.0001));
  // Flat centre, bow concentrated at the rim past uEdgeAttenuation.
  float distToEdge = clamp(-sdf / min(halfSize.x, halfSize.y), 0.0, 1.0);
  float bow = smoothstep(uEdgeAttenuation, 1.0, 1.0 - distToEdge);
  vec2 disp = grad * uDisplacementScale * bow / uResolution;
  vec2 ca = grad * uChromaticOffset * bow;

  vec3 refracted = vec3(0.0);
  float wsum = 0.0;
${taps.join("\n")}
  refracted /= max(wsum, 0.0001);

  // Fresnel rim specular toward the light position.
  vec3 viewN = normalize(vec3(grad, 1.0));
  vec3 lightDir = normalize(vec3(uLight, 1.0));
  float fres = pow(1.0 - clamp(dot(viewN, lightDir), 0.0, 1.0), uFresnelPower);
  vec3 color = refracted + fres * uSpecularIntensity * bow;

  gl_FragColor = vec4(color, 1.0);
}`
}
