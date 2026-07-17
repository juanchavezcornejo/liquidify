// `@liquidify/react/combobox` — per-component subpath entry (LQ-audit Phase 4/5 · §6.7).
//
// Ships only combobox's CSS module (the shared-primitive layer + its own
// rules, composed by scripts/build/compose_react_styles.py) and its JS — a
// combobox-only consumer pays for no other component. The aggregate
// `@liquidify/react` entry remains available as a convenience. The RSC
// "use client" boundary is stamped onto the built entry by
// scripts/postbuild/add-use-client.mjs.
import "../styles/components/combobox.css"

export * from "../components/combobox/combobox"
