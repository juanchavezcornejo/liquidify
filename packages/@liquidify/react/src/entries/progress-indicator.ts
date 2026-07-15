// `@liquidify/react/progress-indicator` — per-component subpath entry (LQ-audit Phase 4 · §6.7).
//
// Ships only progress-indicator's CSS module (the shared-primitive layer + its own rules,
// composed by scripts/build/compose_react_styles.py) and its JS — a progress-indicator-only
// consumer pays for no other component. The aggregate `@liquidify/react` entry
// remains available as a convenience. The RSC `"use client"` boundary is stamped
// onto the built entry by scripts/postbuild/add-use-client.mjs.
import "../styles/components/progress-indicator.css"

export * from "../components/progress-indicator/progress-indicator"
