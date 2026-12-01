// `@liquidify/react/form` — per-component subpath entry (LQ-audit Phase 4 · §6.7).
//
// Ships only form's CSS module (the shared-primitive layer + its own rules,
// composed by scripts/build/compose_react_styles.py) and its JS — a form-only
// consumer pays for no other component. The aggregate `@liquidify/react` entry
// remains available as a convenience. Client implementations keep their source
// "use client" boundaries; this re-export entry stays server-safe.
import "../styles/components/form.css"

export type { FormBodyProps, FormFooterProps, FormHeaderProps, FormProps, SectionProps } from "../components/form/form"
export { Section } from "../components/form/form"
export { Form } from "../families/form"
