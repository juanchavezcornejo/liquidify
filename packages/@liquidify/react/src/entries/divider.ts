// `@liquidify/react/divider` — per-component subpath entry (LQ-audit Phase 4 · §6.7).
//
// Ships only divider's CSS module (the shared-primitive layer + its own rules,
// composed by scripts/build/compose_react_styles.py) and its JS — a divider-only
// consumer pays for no other component. The aggregate `@liquidify/react` entry
// remains available as a convenience. Client implementations keep their source
// "use client" boundaries; this re-export entry stays server-safe.
import "../styles/components/divider.css"

export * from "../components/divider/divider"
