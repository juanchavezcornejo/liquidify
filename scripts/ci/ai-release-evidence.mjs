import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

export const scenarios = [
  "discovery",
  "form",
  "picker",
  "overlay",
  "adaptive-layout",
  "token-theme",
  "unsupported-api",
  "skill-trigger-negative",
]
const uiScenarios = new Set(["form", "picker", "overlay", "adaptive-layout", "token-theme"])
export function validateReleaseEvidence(evidence, catalog, readEvidence) {
  if (evidence.schemaVersion !== 1) throw new Error("Unsupported release evidence schema")
  const expected = Object.fromEntries(catalog.map((item) => [item.package.name, item.fingerprint]))
  for (const clientName of ["Codex", "Claude Code"]) {
    const clients = evidence.clients?.filter((item) => item.client === clientName) ?? []
    if (clients.length !== 1) throw new Error(`Exactly one recorded ${clientName} evaluation is required`)
    const client = clients[0]
    if (!client.version || !client.model || !client.startedAt || !client.finishedAt)
      throw new Error(`${clientName}: client/model versions and timestamps are required`)
    if (
      Object.keys(client.fingerprints ?? {}).length !== Object.keys(expected).length ||
      Object.entries(expected).some(([name, fingerprint]) => client.fingerprints[name] !== fingerprint)
    )
      throw new Error(`${clientName}: stale or missing artifact fingerprints`)
    for (const id of scenarios) {
      const records = client.scenarios?.filter((item) => item.id === id) ?? []
      if (records.length !== 1) throw new Error(`${clientName}: missing or duplicate scenario ${id}`)
      const record = records[0]
      const checks = uiScenarios.has(id)
        ? ["compilation", "browser", "keyboard", "accessibility", "imports", "styling"]
        : ["behavior"]
      if (record.status !== "passed" || checks.some((check) => record.checks?.[check] !== "passed"))
        throw new Error(`${clientName}/${id}: required observable outcome failed or was not recorded`)
      if (!record.prompt || !Array.isArray(record.reruns) || !record.traces?.length)
        throw new Error(`${clientName}/${id}: prompt, reruns, and tool traces are required`)
      for (const trace of record.traces) {
        if (
          !trace.path ||
          !trace.sha256 ||
          createHash("sha256").update(readEvidence(trace.path)).digest("hex") !== trace.sha256
        )
          throw new Error(`${clientName}/${id}: trace is missing or altered`)
      }
    }
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const file = resolve(process.argv[2] ?? "release-evidence.json")
    const catalog = JSON.parse(
      readFileSync(new URL("../../packages/@liquidify/mcp/dist/catalog.json", import.meta.url), "utf8"),
    )
    validateReleaseEvidence(JSON.parse(readFileSync(file, "utf8")), catalog, (path) =>
      readFileSync(resolve(dirname(file), path)),
    )
    console.log(JSON.stringify({ passed: true }))
  } catch (error) {
    console.error(JSON.stringify({ passed: false, error: error.message }))
    process.exitCode = 1
  }
}
