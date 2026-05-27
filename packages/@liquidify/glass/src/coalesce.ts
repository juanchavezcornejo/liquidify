/**
 * Coalesce bursts of calls into a single invocation per microtask.
 *
 * Wraps a side-effecting callback so that, however many times the returned
 * scheduler is called synchronously (or before the queued microtask drains),
 * the callback runs exactly once on the next microtask. Used by
 * {@link GlassRoot} to throttle its document-wide `MutationObserver`: the
 * observer fires on unrelated DOM churn, and without coalescing each delivery
 * would run a `querySelectorAll` (LQ review #1).
 */
export function coalesceMicrotask(callback: () => void): () => void {
  let scheduled = false
  return () => {
    if (scheduled) {
      return
    }
    scheduled = true
    queueMicrotask(() => {
      scheduled = false
      callback()
    })
  }
}
