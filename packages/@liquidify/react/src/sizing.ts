/**
 * The canonical size scale for `@liquidify/react` components.
 *
 * Every size-bearing control draws its `size` prop values from this fixed
 * vocabulary. A component implements only the subset it needs, and `regular`
 * is the default. No component invents ad-hoc size names (e.g. `sm`/`md`/`lg`)
 * — the `component_sizes` checker (ADR-0018) rejects any `*Size` union or
 * inline `size` union that strays outside this set.
 *
 * @remarks Ordered small → large so layout code can reason about adjacency.
 */
export const SIZE_SCALE = ["mini", "small", "regular", "large", "xlarge"] as const

/**
 * A single value from the library's canonical {@link SIZE_SCALE}.
 *
 * Components narrow this to the subset they support, e.g.
 * `export type ToggleSize = Extract<Size, "small" | "regular">`.
 */
export type Size = (typeof SIZE_SCALE)[number]
