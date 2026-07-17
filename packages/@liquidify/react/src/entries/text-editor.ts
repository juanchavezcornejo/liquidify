// `@liquidify/react/text-editor` — per-component subpath entry (LQ-736).
//
// Ships only text-editor's CSS module (the shared-primitive layer + its own
// rules, composed by scripts/build/compose_react_styles.py) and its JS — a
// text-editor-only consumer pays for no other component. The aggregate
// `@liquidify/react` entry remains available as a convenience. The RSC
// "use client" boundary is stamped onto the built entry by
// scripts/postbuild/add-use-client.mjs.
import "../styles/components/text-editor.css"

export * from "../components/text-editor/text-editor"
