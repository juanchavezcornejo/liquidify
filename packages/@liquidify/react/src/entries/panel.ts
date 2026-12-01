// `@liquidify/react/panel` — per-component subpath entry (LQ-754).
//
// Ships only panel's CSS module (the shared-primitive layer + its own rules,
// composed by scripts/build/compose_react_styles.py) and its JS — a panel-only
// consumer pays for no other component. The aggregate `@liquidify/react` entry
// remains available as a convenience. Client implementations keep their source
// "use client" boundaries; this re-export entry stays server-safe.
import "../styles/components/panel.css"

export * from "../components/panel/panel"
