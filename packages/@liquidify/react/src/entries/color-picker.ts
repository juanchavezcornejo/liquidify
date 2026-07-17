// `@liquidify/react/color-picker` — per-component subpath entry (LQ-audit Phase 4/5 · §6.7).
//
// Ships only color-picker's CSS module (the shared-primitive layer + its own
// rules, composed by scripts/build/compose_react_styles.py) and its JS — a
// color-picker-only consumer pays for no other component. The aggregate
// `@liquidify/react` entry remains available as a convenience. The RSC
// "use client" boundary is stamped onto the built entry by
// scripts/postbuild/add-use-client.mjs.
import "../styles/components/color-picker.css"

export * from "../components/color-picker/color-picker"
