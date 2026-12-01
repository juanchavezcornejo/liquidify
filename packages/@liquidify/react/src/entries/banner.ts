// `@liquidify/react/banner` — per-component subpath entry (LQ-751).
//
// Ships only banner's CSS module (the shared-primitive layer + its own rules,
// composed by scripts/build/compose_react_styles.py) and its JS — a banner-only
// consumer pays for no other component. The aggregate `@liquidify/react` entry
// remains available as a convenience. Client implementations keep their source
// "use client" boundaries; this re-export entry stays server-safe.
import "../styles/components/banner.css"

export * from "../components/banner/banner"
