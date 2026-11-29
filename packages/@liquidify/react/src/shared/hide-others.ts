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
 * - **Mid-lifetime churn.** A shared child-list observer reconciles appended,
 *   removed, and reparented background nodes for every live owner. Logical
 *   layer registration exempts owned child popup portals before the observer
 *   runs. Only child-list changes are observed, so our attribute writes cannot
 *   cause a feedback loop. The observer disconnects after the final release.
 * - **Idempotent release.** Safe under React StrictMode's double-invoked
 *   effects: acquire → release → re-acquire re-snapshots the ORIGINAL state
 *   because a full release deletes the entry before the next snapshot.
 *
 * Lives at `src/shared/`, NOT under `components/<name>/`, so the five-file
 * `component_files` convention does not apply — a shared internal primitive,
 * never exported from the package barrel.
 */

import { ownedLayerRoots, type PresentationLayer, subscribePresentationLayers } from "./presentation-layer"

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
  readonly layer?: PresentationLayer
  readonly held: Set<HTMLElement>
}

interface IsolationRegistry {
  readonly hiddenEntries: Map<HTMLElement, HiddenEntry>
  readonly liveOwners: Set<Owner>
  unsubscribe?: () => void
  observer?: MutationObserver
}
// Independently bundled Alert/Dialog/Sheet entries must reference-count the
// same snapshots, just as they share logical ownership through the layer registry.
const isolationKey = Symbol.for("@liquidify/react/modal-isolation/v1")
const globals = globalThis as typeof globalThis & { [isolationKey]?: IsolationRegistry }
// The private state is needed only when an isolation consumer is retained.
const state = /* @__PURE__ */ ((): IsolationRegistry =>
  (globals[isolationKey] ??= { hiddenEntries: new Map(), liveOwners: new Set() }))()

const releaseElement = (element: HTMLElement): void => {
  const entry = state.hiddenEntries.get(element)
  if (entry === undefined || --entry.count > 0) return
  state.hiddenEntries.delete(element)
  if (entry.snapshot.inert) element.setAttribute("inert", "")
  else element.removeAttribute("inert")
  element.inert = entry.snapshot.inertProp
  if (entry.snapshot.ariaHidden === null) element.removeAttribute("aria-hidden")
  else element.setAttribute("aria-hidden", entry.snapshot.ariaHidden)
}
const acquireElement = (element: HTMLElement): void => {
  const entry = state.hiddenEntries.get(element)
  if (entry !== undefined) {
    entry.count++
    return
  }
  state.hiddenEntries.set(element, {
    count: 1,
    snapshot: {
      inert: element.hasAttribute("inert"),
      inertProp: element.inert === true,
      ariaHidden: element.getAttribute("aria-hidden"),
    },
  })
  element.setAttribute("inert", "")
  element.inert = true
  element.setAttribute("aria-hidden", "true")
}

const stopObservingWhenIdle = (): void => {
  if (state.liveOwners.size !== 0) return
  state.unsubscribe?.()
  state.unsubscribe = undefined
  state.observer?.disconnect()
  state.observer = undefined
}

/** Reconcile modal/layer ownership and child-list mutations without observing our own attribute writes. */
const reconcile = (): void => {
  // A removed portal cannot retain background ownership. This also keeps
  // direct manager consumers safe if they remove the root before releasing.
  for (const owner of state.liveOwners)
    if (!owner.except.isConnected) {
      state.liveOwners.delete(owner)
      for (const element of owner.held) releaseElement(element)
      owner.held.clear()
    }
  stopObservingWhenIdle()
  const exemptRoots = new Set<HTMLElement>()
  for (const owner of state.liveOwners) {
    exemptRoots.add(owner.except)
    if (owner.layer !== undefined) for (const root of ownedLayerRoots(owner.layer)) exemptRoots.add(root)
  }
  const targets = new Set<HTMLElement>()
  const collect = (element: HTMLElement): void => {
    if (exemptRoots.has(element)) return
    targets.add(element)
    for (const child of Array.from(element.children) as HTMLElement[]) collect(child)
  }
  for (const child of Array.from(document.body.children) as HTMLElement[]) collect(child)
  for (const owner of state.liveOwners) {
    for (const element of owner.held)
      if (!targets.has(element)) {
        owner.held.delete(element)
        releaseElement(element)
      }
    for (const element of targets)
      if (!owner.held.has(element)) {
        acquireElement(element)
        owner.held.add(element)
      }
  }
}

/** Hide the background while preserving all live modal and owned portal roots. */
export const hideOthers = (except: HTMLElement, layer?: PresentationLayer): (() => void) => {
  const owner: Owner = { except, layer, held: new Set() }
  state.liveOwners.add(owner)
  state.unsubscribe ??= subscribePresentationLayers(reconcile)
  if (state.observer === undefined) {
    state.observer = new MutationObserver(reconcile)
    state.observer.observe(document.body, { childList: true, subtree: true })
  }
  reconcile()
  let released = false
  return () => {
    if (released) return
    released = true
    state.liveOwners.delete(owner)
    for (const element of owner.held) releaseElement(element)
    owner.held.clear()
    if (state.liveOwners.size === 0) {
      stopObservingWhenIdle()
    } else reconcile()
  }
}
