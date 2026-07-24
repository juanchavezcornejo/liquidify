// `@liquidify/react/search-field` — per-component subpath entry (LQ-746, Phase 5).
//
// Ships only search-field's CSS module (the shared-primitive layer + its own
// rules, composed by scripts/build/compose_react_styles.py) and its JS — a
// search-field-only consumer pays for no other component. The aggregate
// `@liquidify/react` entry remains available as a convenience. The RSC
// "use client" boundary is stamped onto the built entry by
// scripts/postbuild/add-use-client.mjs.
import "../styles/components/search-field.css"

export * from "../components/search-field/search-field"
