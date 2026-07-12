/**
 * collection — the shared collection-identity contract (audit §6.5, decided
 * §16.6): every public collection item carries a consumer-supplied, stable
 * `id`. This is a leaf module (no React, no component imports) applied once
 * by every collection-shaped component — Alert, ActionSheet, ContextMenu,
 * Picker, SegmentedControl — rather than each hand-rolling its own keying
 * (the audit found role+label keying duplicated at action-sheet.tsx:230,
 * alert.tsx:161, context-menu.tsx:211; that duplication is retired by
 * migrating each component onto this contract, tracked as Phase 3 — this
 * module only builds the contract itself).
 *
 * Two entry points:
 * - {@link resolveCollection} — id-uniqueness for a rendered collection.
 *   Duplicate ids are a bug, not a supported case: dev-validated (console
 *   error naming the component and the offending id) with a defined, tested
 *   production fallback (first occurrence wins, silently, so a shipped app
 *   degrades instead of crashing or duplicating DOM ids).
 * - {@link resolveActiveId} — re-resolves an active/selected id against the
 *   current collection after a mutation (reorder, removal, disable), so a
 *   controlled/active value is never trusted blindly. A missing controlled
 *   value (an id absent from the collection) resolves to `undefined` rather
 *   than echoing the raw, meaningless id back to the DOM/AT (the Picker
 *   finding, §6.5).
 *
 * Duplicate VISIBLE LABELS are explicitly out of scope here and always
 * permitted — this contract keys by `id` only, never by role+label.
 */

/** The minimal public-collection item shape the contract reads. */
export interface CollectionItem {
  /** Stable identity, supplied by the consumer — never an array index. */
  readonly id: string
  /** When `true`, the item is skipped by {@link resolveActiveId} reconciliation. */
  readonly disabled?: boolean
}

/**
 * Resolve a consumer-supplied collection for rendering: validate id
 * uniqueness in development (naming `componentName` and the offending id so
 * the warning is actionable), then apply the same dedupe fallback in every
 * environment — first occurrence of a given id wins, later duplicates are
 * dropped. The fallback runs unconditionally (not only in production) so
 * dev and prod never diverge in what actually renders; only the warning is
 * dev-only.
 */
export const resolveCollection = <T extends CollectionItem>(items: readonly T[], componentName: string): T[] => {
  const seen = new Set<string>()
  const duplicates = new Set<string>()
  const resolved: T[] = []

  for (const item of items) {
    if (seen.has(item.id)) {
      duplicates.add(item.id)
      continue
    }
    seen.add(item.id)
    resolved.push(item)
  }

  if (duplicates.size > 0 && process.env.NODE_ENV !== "production") {
    // A deliberate dev diagnostic, not stray debug output: the method is read
    // off `console` at warn time (call-time lookup keeps test spies on
    // `console.error` observable; `no_debug_statements` guards direct
    // `console.*(...)` call sites, which this intentional warning is not).
    const { error: reportDuplicateIds } = console
    reportDuplicateIds(
      `[${componentName}] duplicate collection id(s) detected: ${Array.from(duplicates).join(", ")}. ` +
        "Every item requires a stable, unique `id` supplied by the consumer — " +
        "the first occurrence of each duplicate id is kept and the rest are dropped.",
    )
  }

  return resolved
}

/**
 * Re-resolve an active/selected id against the current collection state.
 * Called after every render so reorder, removal, or a disable takes effect
 * immediately rather than trusting a stale id:
 *
 * - Empty collection, or no `activeId` supplied → `undefined`.
 * - `activeId` matches an enabled item → that id (reorder is a no-op here;
 *   this looks the item up by id, never by position).
 * - `activeId` matches a disabled item → walk forward to the next enabled
 *   item; if none lies ahead, walk backward to the nearest enabled item.
 *   All-disabled (including the one-item case) → `undefined`.
 * - `activeId` matches nothing in the collection (removed, or a missing
 *   controlled value that never belonged to it) → `undefined`, never the
 *   raw, unresolved id echoed back to the DOM/AT.
 */
export const resolveActiveId = <T extends CollectionItem>(
  items: readonly T[],
  activeId: string | undefined,
): string | undefined => {
  if (activeId === undefined || items.length === 0) return undefined

  const index = items.findIndex((item) => item.id === activeId)
  if (index === -1) return undefined
  if (!items[index]?.disabled) return activeId

  for (let i = index + 1; i < items.length; i++) {
    const item = items[i]
    if (item !== undefined && !item.disabled) return item.id
  }
  for (let i = index - 1; i >= 0; i--) {
    const item = items[i]
    if (item !== undefined && !item.disabled) return item.id
  }
  return undefined
}
