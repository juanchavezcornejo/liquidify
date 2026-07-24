/**
 * `ariaDataProps` — the `aria-*` / `data-*` passthrough seam every curated
 * component shares.
 *
 * A curated component (Button, Link, …) destructures the named props it
 * documents and renders its own root; any prop it does not name is dropped. That
 * is the intended posture for *most* unknown props (a curated surface is not a
 * `<div>` spread-sink), but it silently breaks composition: when a component is
 * merged onto by a parent {@link Slot} — e.g. `Popup.Trigger asChild` stamping
 * `aria-haspopup` / `aria-expanded` / `aria-controls` / `data-state` onto a
 * `<Button>` trigger — those attributes arrive as merged React props and are
 * dropped at the destructure, so the disclosure ARIA never reaches the DOM node.
 *
 * The fix is deliberately narrow: forward ONLY the `aria-*` / `data-*` subset of
 * the rest props onto the root (never the whole rest object — a curated
 * component must not become an arbitrary prop sink). Filtering here, at one
 * shared spot, keeps the passthrough identical across every component and keeps
 * the public prop surface honest (aria-* / data-* only, no wider leak).
 *
 * @param rest - The component's remaining (un-destructured) props.
 * @returns A new object holding only the `aria-*` and `data-*` entries of `rest`.
 */
export function ariaDataProps(rest: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const key of Object.keys(rest)) {
    if (key.startsWith("aria-") || key.startsWith("data-")) {
      out[key] = rest[key]
    }
  }
  return out
}
