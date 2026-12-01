// `@liquidify/react/alert` — per-component subpath entry (LQ-audit Phase 4 · §6.7).
//
// Ships only alert's CSS module (the shared-primitive layer + its own rules,
// composed by scripts/build/compose_react_styles.py) and its JS — a alert-only
// consumer pays for no other component. The aggregate `@liquidify/react` entry
// remains available as a convenience. Client implementations keep their source
// "use client" boundaries; this re-export entry stays server-safe.
import "../styles/components/alert.css"

export * from "../components/alert/alert"
