// LQ-516 · codemod registry. Each codemod is a pure `(src: string) => string`
// transform applied per file by run.mjs. Ship one per breaking change so
// consumers migrate mechanically — the "codemods on every breaking change"
// half of semver discipline (docs/RELEASE.md "Codemods").

/**
 * Era-two engine rename: `GlassRoot` -> `Material` (ADR-0013), and the dropped
 * `material="interactive"` value -> `"frosted"` (ADR-0012). Word-boundaried so
 * `GlassRootProps` and the like are left alone; idempotent.
 */
function glassrootToMaterial(src) {
  return src
    .replace(/\bGlassRoot\b/g, "Material")
    .replace(/(\bmaterial\s*=\s*["'])interactive(["'])/g, "$1frosted$2")
}

export const codemods = {
  "glassroot-to-material": glassrootToMaterial,
}
