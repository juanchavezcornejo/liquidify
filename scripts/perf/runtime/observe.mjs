// Installed before the first page script, scoped to the dedicated lifecycle pass.
export function observeResources() {
  const active = {}
  const constructed = {}
  const callbacks = {}
  const sources = new Map()
  for (const name of ["ResizeObserver", "MutationObserver", "IntersectionObserver"]) {
    const Original = window[name]
    active[name] = constructed[name] = callbacks[name] = 0
    const subscriptions = new WeakMap()
    window[name] = class extends Original {
      constructor(fn) {
        const location = new Error().stack.split("\n").slice(2, 5).join("\n")
        super((...args) => {
          callbacks[name]++
          fn(...args)
        })
        constructed[name]++
        subscriptions.set(this, new Set())
        this.resourceLocation = location
      }
      observe(target, ...args) {
        super.observe(target, ...args)
        const targets = subscriptions.get(this)
        if (!targets.size) {
          active[name]++
          sources.set(this.resourceLocation, (sources.get(this.resourceLocation) ?? 0) + 1)
        }
        targets.add(target)
      }
      unobserve(target) {
        super.unobserve(target)
        const targets = subscriptions.get(this)
        if (targets.delete(target) && !targets.size) {
          active[name]--
          sources.set(this.resourceLocation, sources.get(this.resourceLocation) - 1)
        }
      }
      disconnect() {
        super.disconnect()
        const targets = subscriptions.get(this)
        if (targets.size) {
          active[name]--
          sources.set(this.resourceLocation, sources.get(this.resourceLocation) - 1)
        }
        targets.clear()
      }
    }
  }
  const timeouts = new Set()
  const intervals = new Set()
  const frames = new Set()
  for (const [schedule, cancel, set, repeating] of [
    ["setTimeout", "clearTimeout", timeouts, false],
    ["setInterval", "clearInterval", intervals, true],
    ["requestAnimationFrame", "cancelAnimationFrame", frames, false],
  ]) {
    const original = window[schedule].bind(window)
    const cleanup = window[cancel].bind(window)
    window[schedule] = (fn, ...args) => {
      const id = original(
        (...rest) => {
          if (!repeating) set.delete(id)
          fn(...rest)
        },
        ...args,
      )
      set.add(id)
      return id
    }
    window[cancel] = (id) => {
      set.delete(id)
      cleanup(id)
    }
  }
  window.resourceCounts = () => ({
    active: { ...active },
    constructed: { ...constructed },
    callbacks: { ...callbacks },
    sources: Object.fromEntries([...sources].filter(([, count]) => count > 0)),
    timers: timeouts.size + intervals.size,
    raf: frames.size,
    liveGlass: document.querySelectorAll(".lq-glass").length,
  })
}
