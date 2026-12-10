/** Measure each changed surface before applying writes that can invalidate its siblings' styles. */
type Measure = () => (() => void) | undefined

interface DocumentObserver {
  readonly observer: ResizeObserver
  readonly surfaces: Map<Element, Set<Measure>>
}

const observers = new WeakMap<Document, DocumentObserver>()

export function observeCurvature(el: HTMLElement, measure: Measure): (() => void) | undefined {
  const doc = el.ownerDocument
  const Observer = doc.defaultView?.ResizeObserver ?? globalThis.ResizeObserver
  if (typeof Observer !== "function") return

  let pool = observers.get(doc)
  if (!pool) {
    const surfaces = new Map<Element, Set<Measure>>()
    const observer = new Observer((entries) => {
      const writes: Array<() => void> = []
      for (const entry of entries) {
        const readers = surfaces.get(entry.target)
        if (!readers) continue
        for (const read of readers) {
          const write = read()
          if (write) writes.push(write)
        }
      }
      for (const write of writes) write()
    })
    pool = { observer, surfaces }
    observers.set(doc, pool)
  }
  const { observer, surfaces } = pool
  let readers = surfaces.get(el)
  if (!readers) {
    readers = new Set()
    surfaces.set(el, readers)
    observer.observe(el)
  }
  readers.add(measure)
  return () => {
    if (!readers.delete(measure)) return
    if (!readers.size) {
      surfaces.delete(el)
      observer.unobserve(el)
    }
    if (!surfaces.size) {
      observer.disconnect()
      observers.delete(doc)
    }
  }
}
