// `@liquidify/react/page-control` — per-component subpath entry (LQ-715).
//
// Ships only page-control's CSS module (composed by scripts/build/compose_react_styles.py)
// and its JS — a page-control-only consumer pays for no other component. The
// aggregate `@liquidify/react` entry remains available as a convenience. Client implementations keep their source
// "use client" boundaries; this re-export entry stays server-safe.
import "../styles/components/page-control.css"

export * from "../components/page-control/page-control"
