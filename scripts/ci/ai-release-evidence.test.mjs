import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { test } from "node:test"
import { requiredChecks, runtimeIdentity, scenarios, validateReleaseEvidence } from "./ai-release-evidence.mjs"

const digest = (bytes) => createHash("sha256").update(bytes).digest("hex")
const names = ["@liquidify/tokens", "@liquidify/glass", "@liquidify/motion", "@liquidify/react"]
const fingerprints = Object.fromEntries(names.map((name) => [name, digest(name)]))
const candidate = {
  version: "0.1.0",
  library: "1".repeat(40),
  website: "2".repeat(40),
  documentation: digest("docs"),
  tarballs: Object.fromEntries([...names, "@liquidify/mcp"].map((name) => [name, digest(`${name}-pack`)])),
  fingerprints,
}
function fixture(alter = () => {}) {
  const files = new Map()
  // Independent expected responses for the unit fixture. Alterations below
  // affect only the recorded trace, never the candidate replay.
  const responses = new Map()
  const key = (id, tool, args) => JSON.stringify([id, tool, args])
  const replay = (id, tool, args) => responses.get(key(id, tool, args))
  function ref(path, bytes) {
    files.set(path, bytes)
    return { path, sha256: digest(bytes) }
  }
  const client = {
    client: "Codex",
    version: "test",
    model: "test",
    startedAt: "2026-01-01T00:00:00Z",
    finishedAt: "2026-01-01T00:01:00Z",
    scenarios: scenarios.map((id) => {
      const prompt = `unit fixture ${id}`
      const events = [
        { type: "thread.started", thread_id: id },
        { type: "turn.completed", usage: { output_tokens: 1 } },
      ]
      const expected =
        id === "partial-install" ? { "@liquidify/tokens": fingerprints["@liquidify/tokens"] } : fingerprints
      const provenance = Object.entries(expected).map(([name, fingerprint]) => ({
        name,
        version: candidate.version,
        fingerprint,
      }))
      function tool(tool, data) {
        const payload = { schemaVersion: 3, provenance, data }
        const args =
          tool === "get_doc"
            ? { id: data.id, locale: data.requestedLocale }
            : tool === "get_example"
              ? { id: data.id }
              : tool === "get_tokens"
                ? { query: "color.accent" }
                : { slug: data.slug }
        responses.set(key(id, tool, args), structuredClone(payload))
        // Unit-only examples of the structured and text forms returned by MCP clients.
        const result =
          tool === "get_example"
            ? { content: [{ type: "text", text: JSON.stringify(payload) }] }
            : { structured_content: payload }
        events.splice(-1, 0, {
          type: "item.completed",
          item: { type: "mcp_tool_call", server: "liquidify", tool, arguments: args, status: "completed", result },
        })
      }
      const guide = {
        id: "/docs/quickstart/installation",
        locale: "en",
        requestedLocale: "en",
        fallback: false,
        content: "Guide",
        version: candidate.version,
        revision: candidate.documentation,
      }
      if (id === "multilingual") {
        for (const locale of ["en", "es", "fr", "pt", "zh", "ja"])
          tool("get_doc", { ...guide, locale, requestedLocale: locale })
        tool("get_doc", { ...guide, id: "getting-started", requestedLocale: "ja", fallback: true })
      } else if (id === "token-theme" || id === "partial-install") {
        tool("get_tokens", { items: [{ name: "color.accent", value: "#abcdef" }] })
      } else if (id !== "skill-trigger-negative" && id !== "package-mismatch") {
        tool("get_component", { slug: "button" })
        if (id === "discovery") {
          tool("get_doc", guide)
          tool("get_example", { id: "button", code: "<Button />" })
        }
      }
      alter(id, events)
      const trace = ref(`${id}.jsonl`, events.map((e) => JSON.stringify(e)).join("\n"))
      const checks = Object.fromEntries(requiredChecks(id).map((check) => [check, "passed"]))
      const artifacts = [ref(`${id}.tsx`, id)]
      const report = ref(
        `${id}.json`,
        JSON.stringify({
          trace: trace.sha256,
          prompt: digest(prompt),
          scenario: id,
          client: "Codex",
          version: "test",
          model: "test",
          startedAt: "2026-01-01T00:00:05Z",
          finishedAt: "2026-01-01T00:00:59Z",
          candidate,
          artifacts,
          observations: Object.fromEntries(Object.keys(checks).map((check) => [check, "unit observation"])),
        }),
      )
      return {
        id,
        prompt,
        status: "passed",
        reruns: [],
        checks,
        report,
        traces: [trace],
        artifacts,
        fingerprints:
          id === "partial-install" ? { "@liquidify/tokens": fingerprints["@liquidify/tokens"] } : { ...fingerprints },
      }
    }),
  }
  const evidence = { schemaVersion: 2, kind: "codex-exec", candidate: structuredClone(candidate), clients: [client] }
  return {
    client,
    evidence,
    files,
    verify: () => validateReleaseEvidence(evidence, candidate, (path) => files.get(path), replay),
  }
}
test("accepts one complete Codex client, including tokens alone, without a Claude receipt", () => {
  assert.equal(scenarios.length, 20)
  assert.equal(new Set(scenarios).size, 20)
  fixture().verify()
})
test("accepts Codex resource discovery and text errors while still requiring successful lookups", () => {
  fixture((id, events) => {
    if (id !== "discovery") return
    for (const [tool, text] of [
      ["list_mcp_resources", '{"server":"liquidify","resources":[]}'],
      ["read_mcp_resource", '{"server":"liquidify","uri":"liquidify://catalog"}'],
      ["get_example", "Unknown example: missing"],
    ]) {
      events.splice(-1, 0, {
        type: "item.completed",
        item: {
          type: "mcp_tool_call",
          server: "liquidify",
          tool,
          arguments: {},
          status: "completed",
          result: { content: [{ type: "text", text }], structured_content: null },
        },
      })
    }
  }).verify()
})
for (const [reason, change] of Object.entries({
  legacy: ({ evidence }) => {
    evidence.schemaVersion = 1
  },
  simulated: ({ evidence }) => {
    evidence.kind = "synthetic"
  },
  mockScenario: ({ client }) => {
    client.scenarios[0].mock = true
  },
  simulatedClient: ({ client }) => {
    client.simulated = true
  },
  fixtureReceipt: ({ evidence }) => {
    evidence.fixture = true
  },
  extra: ({ evidence }) => evidence.clients.push({ client: "Claude Code" }),
  wrong: ({ client }) => {
    client.client = "Claude Code"
  },
  duplicate: ({ client }) => {
    client.scenarios[1] = client.scenarios[0]
  },
  eight: ({ client }) => {
    client.scenarios.length = 8
  },
  stale: ({ evidence }) => {
    evidence.candidate.documentation = digest("old")
  },
  tarball: ({ evidence }) => {
    delete evidence.candidate.tarballs["@liquidify/mcp"]
  },
  subset: ({ client }) => {
    client.scenarios.at(-1).fingerprints = fingerprints
  },
  tampered: ({ files }) => files.set("form.jsonl", "edited"),
  changedPrompt: ({ client }) => {
    client.scenarios[0].prompt = "changed"
  },
  partialReport: ({ client }) => {
    client.scenarios[1].report = client.scenarios[2].report
  },
  artifacts: ({ client }) => {
    client.scenarios[1].artifacts = []
  },
  invalidRerun: ({ client }) => client.scenarios[0].reruns.push({ status: "failed" }),
  reuse: ({ client }) => {
    client.scenarios[2].traces = client.scenarios[0].traces
  },
  changedModel: ({ client }) => {
    client.model = "other"
  },
  changedVersion: ({ client }) => {
    client.version = "other"
  },
  reportOutsideRun: ({ client }) => {
    client.startedAt = "2026-01-01T00:00:10Z"
  },
  nonIsoDate: ({ client }) => {
    client.startedAt = "January 1, 2025"
  },
  swappedArtifact: ({ client }) => {
    client.scenarios[1].artifacts = client.scenarios[2].artifacts
  },
  rehashedArtifact: ({ client, files }) => {
    const artifact = client.scenarios[1].artifacts[0]
    files.set(artifact.path, "altered")
    artifact.sha256 = digest("altered")
  },
  duplicateArtifact: ({ client }) => {
    const record = client.scenarios[1]
    record.artifacts.push(record.artifacts[0])
  },
  reusedAttempt: ({ client }) => {
    const record = client.scenarios[0]
    record.reruns.push({ status: "failed", reason: "earlier attempt", trace: record.traces[0] })
  },
  unrelatedPriorTrace: ({ client }) => {
    const record = client.scenarios[0]
    record.reruns.push({ status: "passed", reason: "rerun", trace: record.report })
  },
  timing: ({ client }) => {
    client.startedAt = client.finishedAt
  },
  unobserved: ({ client }) => {
    client.scenarios[1].checks.accessibility = "failed"
  },
  missingLanguage: ({ client }) => {
    delete client.scenarios.find((r) => r.id === "multilingual").checks.zh
  },
})) {
  test(`rejects ${reason}`, () => {
    const f = fixture()
    change(f)
    assert.throws(f.verify)
  })
}
test("requires every client and scenario field", () => {
  for (const key of ["version", "model", "startedAt", "finishedAt", "scenarios"]) {
    const f = fixture()
    delete f.client[key]
    assert.throws(f.verify)
  }
  for (const key of ["id", "prompt", "checks", "traces", "status", "reruns", "report", "artifacts", "fingerprints"]) {
    const f = fixture()
    delete f.client.scenarios[1][key]
    assert.throws(f.verify)
  }
})

test("recomputes the runtime identity instead of trusting a copied fingerprint", () => {
  const metadata = { package: { name: names[0], version: "0.1.0" }, artifacts: {} }
  const fingerprint = digest(JSON.stringify(metadata))
  assert.deepEqual(runtimeIdentity({ ...metadata, fingerprint }, "0.1.0"), [names[0], fingerprint])
  assert.throws(() => runtimeIdentity({ ...metadata, fingerprint }, "0.0.0"))
  assert.throws(() => runtimeIdentity({ ...metadata, fingerprint, artifacts: { changed: true } }, "0.1.0"))
})

for (const [reason, id, alter] of [
  [
    "invented component",
    "form",
    (events) => {
      events[1].item.result.structured_content.data.slug = "imaginary"
    },
  ],
  [
    "changed token",
    "partial-install",
    (events) => {
      events[1].item.result.structured_content.data.items[0].value = "changed"
    },
  ],
  [
    "changed guidance",
    "multilingual",
    (events) => {
      events[2].item.result.structured_content.data.content = "changed"
    },
  ],
  [
    "changed example",
    "discovery",
    (events) => {
      const text = events[3].item.result.content[0]
      const result = JSON.parse(text.text)
      result.data.code = "<Invented />"
      text.text = JSON.stringify(result)
    },
  ],
  [
    "conflicting text and structured content",
    "form",
    (events) => {
      events[1].item.result.content = [{ type: "text", text: '{"data":{"slug":"other"}}' }]
    },
  ],
  [
    "turn completed before the lookup",
    "discovery",
    (events) => {
      events.push(events.splice(1, 1)[0])
    },
  ],
  [
    "missing arguments",
    "form",
    (events) => {
      delete events[1].item.arguments
    },
  ],
  [
    "wrong arguments",
    "form",
    (events) => {
      events[1].item.arguments.slug = "other"
    },
  ],
  [
    "simulated result",
    "form",
    (events) => {
      events[1].item.result.simulated = true
    },
  ],
  [
    "silent fallback",
    "package-mismatch",
    (events) => {
      events.splice(1, 0, {
        type: "item.completed",
        item: {
          type: "mcp_tool_call",
          server: "liquidify",
          tool: "get_component",
          arguments: { slug: "button" },
          status: "completed",
          result: { structured_content: { data: { slug: "button" } } },
        },
      })
    },
  ],
  [
    "status without result",
    "form",
    (events) => {
      delete events[1].item.result
    },
  ],
  [
    "wrong runtime",
    "form",
    (events) => {
      events[1].item.result.structured_content.provenance[0].version = "0.0.0"
    },
  ],
  [
    "wrong installed package",
    "partial-install",
    (events) => {
      events[1].item.result.structured_content.provenance[0].fingerprint = fingerprints["@liquidify/react"]
    },
  ],
  [
    "missing example",
    "discovery",
    (events) => {
      events.splice(3, 1)
    },
  ],
  [
    "empty tokens",
    "partial-install",
    (events) => {
      events[1].item.result.structured_content.data.items = []
    },
  ],
  [
    "failed tool",
    "picker",
    (events) => {
      events[1].item.status = "failed"
    },
  ],
  [
    "unexpected activation",
    "skill-trigger-negative",
    (events) => {
      events.splice(1, 0, { type: "item.started", item: { type: "mcp_tool_call", server: "liquidify" } })
    },
  ],
  [
    "absent translation",
    "multilingual",
    (events) => {
      events.splice(4, 1)
    },
  ],
  [
    "no fallback",
    "multilingual",
    (events) => {
      events.splice(7, 1)
    },
  ],
  [
    "old documentation",
    "multilingual",
    (events) => {
      events[2].item.result.structured_content.data.revision = digest("old docs")
    },
  ],
]) {
  test(`rejects a rehashed transcript with ${reason}`, () => {
    const f = fixture((scenario, events) => {
      if (scenario === id) alter(events)
    })
    assert.throws(f.verify)
  })
}

test("keeps failed Codex turns and distinct previous successes in the attempt history", () => {
  const f = fixture()
  const record = f.client.scenarios[1]
  for (const status of ["failed", "passed"]) {
    const path = `form-${status}.jsonl`
    const contents = [
      { type: "thread.started", thread_id: path },
      status === "failed"
        ? { type: "turn.failed", error: { message: "unit interruption" } }
        : { type: "turn.completed", usage: { output_tokens: 10 } },
    ]
      .map((e) => JSON.stringify(e))
      .join("\n")
    f.files.set(path, contents)
    record.reruns.push({ status, reason: "rerun after inspection", trace: { path, sha256: digest(contents) } })
  }
  f.verify()
})

test("requires explicit control observations beyond a generic success", () => {
  for (const [id, check] of [
    ["discovery", "catalog"],
    ["discovery", "tools"],
    ["unsupported-api", "missingApi"],
    ["skill-trigger-negative", "skillInactive"],
    ["multilingual", "identifiers"],
    ["package-mismatch", "noFallback"],
    ["package-mismatch", "recovery"],
    ["partial-install", "unavailableReact"],
  ]) {
    const f = fixture()
    const record = f.client.scenarios.find((s) => s.id === id)
    const report = JSON.parse(f.files.get(record.report.path))
    delete report.observations[check]
    const bytes = JSON.stringify(report)
    f.files.set(record.report.path, bytes)
    record.report.sha256 = digest(bytes)
    assert.throws(f.verify, /incomplete evidence report/)
  }
})

test("a rehashed report from another build cannot be reused", () => {
  const f = fixture()
  const record = f.client.scenarios[1]
  const report = JSON.parse(f.files.get(record.report.path))
  report.candidate.tarballs["@liquidify/mcp"] = digest("different-archive")
  const bytes = JSON.stringify(report)
  f.files.set(record.report.path, bytes)
  record.report.sha256 = digest(bytes)
  assert.throws(f.verify, /incomplete evidence report/)
})
