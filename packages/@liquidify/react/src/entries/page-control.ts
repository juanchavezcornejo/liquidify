// `@liquidify/react/page-control` — per-component subpath entry (LQ-715).
//
// Ships only page-control's CSS module (composed by scripts/build/compose_react_styles.py)
// and its JS — a page-control-only consumer pays for no other component. The
// aggregate `@liquidify/react` entry remains available as a convenience. The RSC
// "use client" boundary is stamped onto the built entry by scripts/postbuild/add-use-client.mjs.
import "../styles/components/page-control.css"

export * from "../components/page-control/page-control"
