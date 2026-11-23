import { spawnSync } from "node:child_process"
import { readFileSync } from "node:fs"
const result = spawnSync("pnpm", ["audit", "--prod", "--json"], { encoding: "utf8" })
if (result.error) throw result.error
let report
try {
  report = JSON.parse(result.stdout)
} catch {
  throw new Error(`Dependency audit unavailable: ${result.stderr}`)
}
const exceptions = JSON.parse(readFileSync(new URL("../audit-exceptions.json", import.meta.url), "utf8"))
if (!report.advisories || typeof report.advisories !== "object" || Array.isArray(report.advisories)) throw new Error("Unsupported dependency advisory schema")
const advisoryEntries = Object.entries(report.advisories ?? {}).filter(([, a]) =>
  a.findings.some((f) =>
    f.paths.some((p) => p.startsWith("packages/@liquidify/mcp > ") || p.startsWith("packages__@liquidify__mcp>")),
  ),
)
if (!report.metadata?.vulnerabilities) throw new Error("Unsupported or incomplete dependency audit response")
const failures = advisoryEntries.filter(
  ([id, a]) =>
    ["high", "critical"].includes(a.severity) &&
    !exceptions.some((e) => e.id === id && e.reason && e.reviewedBy && e.reviewUrl && Date.parse(e.expires) > Date.now()),
)
if (failures.length)
  throw new Error(`High/critical vulnerabilities: ${failures.map(([id, a]) => `${id}: ${a.title}`).join("; ")}`)
console.log("Production dependency audit: no unexcepted high/critical advisories")
