// `@liquidify/react/empty-state` — per-component subpath entry (LQ-audit Phase 4 · §6.7).
//
// Ships only empty-state's CSS module (the shared-primitive layer + its own rules,
// composed by scripts/build/compose_react_styles.py) and its JS — a empty-state-only
// consumer pays for no other component. The aggregate `@liquidify/react` entry
// remains available as a convenience. The RSC `"use client"` boundary is stamped
// onto the built entry by scripts/postbuild/add-use-client.mjs.
import "../styles/components/empty-state.css"

export * from "../components/empty-state/empty-state"
