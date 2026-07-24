/**
 * hide-others — the reference-counted background-isolation manager behind the
 * modal "hide others" contract (audit §5 P0.B5 / §16.10).
 *
 * {@link Overlay} (and any future modal surface) calls {@link hideOthers} with
 * its own portal root on open and invokes the returned release function on
 * close. The manager stamps `inert` + `aria-hidden="true"` on every other
 * `<body>` child so a screen-reader virtual cursor / find-in-page cannot reach
 * the background (APG dialog-modal "hide others", as Radix/React-Aria do) —
 * but, unlike a naive per-overlay effect, it is safe under nesting and
 * pre-existing page state:
 *
 * - **Snapshot restore.** The attribute state each element carried *before*
 *   the first owner hid it is recorded and restored exactly — a child that was
 *   already `inert`/`aria-hidden` never becomes interactive on close, and a
 *   pre-existing `aria-hidden="false"` comes back as `"false"`, not removal.
 * - **Reference counting.** Each concurrent owner (stacked / nested overlays)
 *   increments per-element ownership; the original snapshot is restored only
 *   when the FINAL owner releases, in any release order (LIFO or FIFO).
 * - **Live-owner exemption.** The exempt root of every live owner is never
 *   hidden — one overlay can no longer stamp another overlay's portal root
 *   (or its own) inert.
 * - **Mid-lifetime churn.** Elements mounted between two acquires are picked
 *   up by the later acquire; elements unmounted before release are restored
 *   harmlessly (attribute writes on detached nodes are no-ops for the page).
 *   KNOWN HOLE: ownership is snapshotted at acquire time, so a `<body>` child
 *   mounted while overlay A is already open is never owned by A — it is hidden
 *   only when a later overlay B acquires, and becomes interactive again when B
 *   releases even though A is still modal. Closing the leak would take a
 *   MutationObserver re-sweeping `<body>` for every live owner; until then the
 *   contract is "hidden-at-acquire", a documented deviation from full APG
 *   hide-others (still strictly safer than the pre-P0.B5 per-overlay effect).
 * - **Idempotent release.** Safe under React StrictMode's double-invoked
 *   effects: acquire → release → re-acquire re-snapshots the ORIGINAL state
 *   because a full release deletes the entry before the next snapshot.
 *
 * Lives at `src/shared/`, NOT under `components/<name>/`, so the five-file
 * `component_files` convention does not apply — a shared internal primitive,
 * never exported from the package barrel.
 */

/** The attribute state an element carried before its first owner hid it. */
interface Snapshot {
  /** Whether the element already had the `inert` attribute. */
  readonly inert: boolean
  /** The prior `inert` IDL-property value (set alongside the attribute; the modern DOM API). */
  readonly inertProp: boolean
  /** The prior `aria-hidden` value, or `null` when the attribute was absent. */
  readonly ariaHidden: string | null
}

/** Per-element bookkeeping: how many live owners hold it + the pre-hide state. */
interface HiddenEntry {
  count: number
  readonly snapshot: Snapshot
}

/** A live owner: its exempt root and the elements it holds a count on. */
interface Owner {
  readonly except: HTMLElement
  readonly held: readonly HTMLElement[]
}

/** Every element currently hidden by at least one owner. */
const hiddenEntries = new Map<HTMLElement, HiddenEntry>()

/** Every owner that has acquired and not yet released. */
const liveOwners = new Set<Owner>()

/**
 * Hide every `<body>` child except `except` (and every live owner's exempt
 * root) behind `inert` + `aria-hidden="true"`, and return a release function.
 * Pre-existing attribute state is snapshotted on first hide and restored
 * exactly when the final owner releases; the release is idempotent.
 */
export const hideOthers = (except: HTMLElement): (() => void) => {
  const held: HTMLElement[] = []
  const owner: Owner = { except, held }
  liveOwners.add(owner)

  const exemptRoots = new Set<HTMLElement>()
  for (const live of liveOwners) exemptRoots.add(live.except)

  // Collect every background element OUTSIDE the exempt overlay subtrees. We
  // descend the full subtree (not just the top-level `<body>` children) so the
  // actual background content — a `<main>` nested inside a framework's render
  // root, not only the root wrapper — is itself isolated, matching the APG
  // dialog-modal "hide others" intent even when the app mounts under a wrapper.
  // An exempt root (a live overlay's own portal) and everything inside it is
  // skipped so the modal stays interactive.
  const targets: HTMLElement[] = []
  const collect = (el: HTMLElement): void => {
    if (exemptRoots.has(el)) return
    targets.push(el)
    for (const child of Array.from(el.children) as HTMLElement[]) collect(child)
  }
  for (const el of Array.from(document.body.children) as HTMLElement[]) collect(el)

  for (const el of targets) {
    const entry = hiddenEntries.get(el)
    if (entry === undefined) {
      hiddenEntries.set(el, {
        count: 1,
        snapshot: {
          inert: el.hasAttribute("inert"),
          inertProp: el.inert === true,
          ariaHidden: el.getAttribute("aria-hidden"),
        },
      })
      el.setAttribute("inert", "")
      el.inert = true
      el.setAttribute("aria-hidden", "true")
    } else {
      entry.count += 1
    }
    held.push(el)
  }

  let released = false
  return () => {
    if (released) return
    released = true
    liveOwners.delete(owner)
    for (const el of held) {
      const entry = hiddenEntries.get(el)
      if (entry === undefined) continue
      entry.count -= 1
      if (entry.count > 0) continue
      hiddenEntries.delete(el)
      if (entry.snapshot.inert) el.setAttribute("inert", "")
      else el.removeAttribute("inert")
      el.inert = entry.snapshot.inertProp
      if (entry.snapshot.ariaHidden === null) el.removeAttribute("aria-hidden")
      else el.setAttribute("aria-hidden", entry.snapshot.ariaHidden)
    }
  }
}
