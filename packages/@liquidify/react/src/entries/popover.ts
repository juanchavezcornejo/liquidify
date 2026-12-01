// `@liquidify/react/popover` — per-component subpath entry (LQ-audit Phase 4/5 · §6.7).
//
// Ships only popover's CSS module (the shared-primitive layer + its own
// rules, composed by scripts/build/compose_react_styles.py) and its JS — a
// popover-only consumer pays for no other component. The aggregate
// `@liquidify/react` entry remains available as a convenience. Client implementations keep their source
// "use client" boundaries; this re-export entry stays server-safe.
import "../styles/components/popover.css"

export * from "../components/popover/popover"
