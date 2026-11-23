import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { test } from "node:test"
import { scenarios, validateReleaseEvidence } from "./ai-release-evidence.mjs"

const trace = "recorded tool trace"
const hash = createHash("sha256").update(trace).digest("hex")
const catalog = [{ package: { name: "@liquidify/react" }, fingerprint: hash }]
const passing = () => ({
  schemaVersion: 1,
  clients: ["Codex", "Claude Code"].map((client) => ({
    client,
    version: "test",
    model: "test",
    startedAt: "2026-11-15T00:00:00Z",
    finishedAt: "2026-11-15T00:01:00Z",
    fingerprints: { "@liquidify/react": hash },
    scenarios: scenarios.map((id) => ({
      id,
      status: "passed",
      prompt: "test fixture",
      reruns: [],
      checks: Object.fromEntries(
        ["compilation", "browser", "keyboard", "accessibility", "imports", "styling", "behavior"].map((key) => [
          key,
          "passed",
        ]),
      ),
      traces: [{ path: "trace.jsonl", sha256: hash }],
    })),
  })),
})
test("release requires both clients and every observable result for current artifacts", () => {
  validateReleaseEvidence(passing(), catalog, () => trace)
  const missing = passing()
  missing.clients.pop()
  assert.throws(() => validateReleaseEvidence(missing, catalog, () => trace), /Claude Code/)
  const stale = passing()
  stale.clients[0].fingerprints["@liquidify/react"] = "stale"
  assert.throws(() => validateReleaseEvidence(stale, catalog, () => trace), /stale/)
  const failed = passing()
  failed.clients[0].scenarios.find((item) => item.id === "form").checks.accessibility = "failed"
  assert.throws(() => validateReleaseEvidence(failed, catalog, () => trace), /observable/)
  const negative = passing()
  negative.clients[0].scenarios.pop()
  assert.throws(() => validateReleaseEvidence(negative, catalog, () => trace), /skill-trigger-negative/)
  assert.throws(() => validateReleaseEvidence(passing(), catalog, () => "modified"), /altered/)
})
