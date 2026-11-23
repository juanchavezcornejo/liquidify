import type { Maturity } from "./types"

/**
 * This file contains only editorial decisions that cannot be recovered from
 * package exports, TypeScript, specs, stories, or the legacy documentation.
 */
export const PACKAGE_MATURITY: Readonly<Record<`@liquidify/${string}`, Maturity>> = {
  "@liquidify/glass": "experimental",
  "@liquidify/motion": "experimental",
  "@liquidify/react": "experimental",
  "@liquidify/tokens": "experimental",
}

/** Documentation pages for deliberate variants, not standalone exports. */
export const VARIANT_DOC_EXCEPTIONS = [
  {
    docSlug: "picker-radio-group",
    parentSlug: "picker",
    variant: "radioGroup",
  },
  {
    docSlug: "toggle-checkbox",
    parentSlug: "toggle",
    variant: "checkbox",
  },
] as const

/** Specs may lead implementation. They enter the public catalog only once exported. */
export const SPEC_ONLY_EXCLUSIONS: Readonly<Record<string, string>> = {
  panel: "Panel has a specification but no public @liquidify/react export.",
}
