import { readdirSync, readFileSync, writeFileSync } from "node:fs"
import { join, resolve } from "node:path"

const dir = resolve(process.argv[2])
const json = (name) => JSON.parse(readFileSync(join(dir, `${name}.json`), "utf8"))
const percentile = (list, q = 0.95) =>
  list.length ? [...list].sort((a, b) => a - b)[Math.ceil(q * list.length) - 1] : null
const summary = {}
for (const scenario of ["control", "glass", "overlay", "collection"]) {
  const collect = (id) => {
    const { rows, entries, profiles } = json(id)
    const q = (field) => percentile(rows.map((x) => x[field]))
    const interactions = new Map()
    for (const e of entries.event.filter((e) => e.interactionId > 0))
      interactions.set(e.interactionId, Math.max(e.duration, interactions.get(e.interactionId) ?? 0))
    return {
      count: rows.length,
      mount: q("mount"),
      update: q("update"),
      unmount: q("unmount"),
      frame: percentile(rows.flatMap((r) => r.scroll?.frameMs ?? [])),
      inputDelay: percentile(entries.inputDelay.map((e) => e.delay)),
      observedInteraction: percentile([...interactions.values()]),
      aboveEventThreshold: interactions.size,
      clicks: entries.inputDelay.length,
      longTaskCount: entries.longtask.length,
      longTaskMax: entries.longtask.length ? Math.max(...entries.longtask.map((e) => e.duration)) : 0,
      layouts: q("layout"),
      styleRecalculations: q("style"),
      render: percentile(profiles.map((p) => p.actualDuration)),
      commit: percentile(entries.commits.map((c) => c.duration)),
    }
  }
  const batches = readdirSync(dir)
    .filter((n) => new RegExp(`^production-${scenario}-\\d+\\.json$`).test(n))
    .map((n) => collect(n.slice(0, -5)))
  const profile = collect(`profiling-${scenario}-1`)
  const { before, rows, after } = json(`lifecycle-${scenario}`)
  summary[scenario] = {
    batches,
    profile,
    lifecycle: {
      before,
      after,
      postGcHeapP95: percentile(rows.map((r) => r.usedBytes)),
      postGcHeapMax: Math.max(...rows.map((r) => r.usedBytes)),
      postGcDetachedMax: Math.max(...rows.map((r) => r.detached.length)),
      postGcListenerMax: Math.max(...rows.map((r) => r.dom.jsEventListeners)),
    },
  }
}
writeFileSync(join(dir, "summary.json"), JSON.stringify(summary, null, 2))
