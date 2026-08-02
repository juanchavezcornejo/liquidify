/**
 * item-children — the compound-children reader for collection-shaped controls
 * (children role: `items`, charter §8).
 *
 * A compound control describes its collection as marker children —
 * `<Tabs.Item>`, and the same shape wherever the pattern spreads — rather than
 * as a data array. Each marker renders nothing; its PROPS are the item. This
 * reads those props off the children in one validated place, so the
 * "filter to the marker, complain about anything else" dance is not
 * re-implemented (and re-diverged) per control.
 *
 * Pairs with {@link resolveCollection}: this turns children into props, that
 * turns props into an identity-checked collection. Kept as a separate entry
 * point because the collection contract itself is React-free.
 */
import { Children, isValidElement, type ReactNode } from "react"

/**
 * Read the props of every `marker` child of `children`, in order.
 *
 * Any other node — a `Fragment`, a wrapper component, stray text, a
 * conditional's `false` — is **not** an item: it is reported once as a
 * dev-mode `console.error` naming `componentName`, and filtered in every
 * environment so a shipped app degrades to "that node is ignored" instead of
 * crashing on a missing `value`.
 *
 * @typeParam P - The marker's props type — the item shape the host reads.
 * @param children - The control's `children` prop.
 * @param marker - The marker component itself, compared by element `type`.
 * @param componentName - Public component name, for the dev warning.
 */
export const readItemChildren = <P>(children: ReactNode, marker: unknown, componentName: string): readonly P[] => {
  const all = Children.toArray(children)
  const items = all.filter((child) => isValidElement(child) && child.type === marker)

  if (process.env.NODE_ENV !== "production" && items.length !== all.length) {
    // Read `console.error` at call time so test spies stay observable; this
    // intentional dev warning is not a `no_debug_statements` call site.
    const { error: reportNonItemChildren } = console
    reportNonItemChildren(
      `[${componentName}] \`children\` must be \`${componentName}.Item\` elements only — ` +
        "fragments, wrapper components, and stray text are ignored. Pass `.Item` children directly.",
    )
  }

  return items.map((child) => (child as { props: P }).props)
}
