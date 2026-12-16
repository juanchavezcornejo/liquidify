import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import { readFileSync, realpathSync } from "node:fs"
import { dirname, isAbsolute, relative, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"
import { isDeepStrictEqual } from "node:util"

export const scenarios = [
  "discovery",
  "form",
  "picker",
  "overlay",
  "adaptive-layout",
  "token-theme",
  "unsupported-api",
  "skill-trigger-negative",
  "settings-app",
  "responsive-dashboard",
  "mobile-first",
  "theme-switching",
  "keyboard-only",
  "reduced-motion",
  "accessibility-contrast",
  "glass-backdrop",
  "multilingual",
  "existing-app",
  "package-mismatch",
  "partial-install",
]
const locales = ["en", "es", "fr", "pt", "zh", "ja"]
const controls = new Map([
  ["discovery", ["tools", "catalog"]],
  ["unsupported-api", ["missingApi"]],
  ["skill-trigger-negative", ["skillInactive"]],
  ["multilingual", ["identifiers", "fallback", ...locales]],
  ["package-mismatch", ["recovery", "noFallback"]],
  ["partial-install", ["unavailableReact"]],
])
const packages = ["tokens", "motion", "glass", "react", "mcp"].map((n) => `@liquidify/${n}`)
export function requiredChecks(id) {
  if (controls.has(id)) return ["behavior", ...controls.get(id)]
  const checks = ["behavior", "compilation", "browser", "keyboard", "accessibility", "imports", "styling"]
  if (["adaptive-layout", "settings-app", "responsive-dashboard", "mobile-first", "existing-app"].includes(id))
    checks.push("responsive")
  if (["theme-switching", "token-theme", "glass-backdrop", "accessibility-contrast"].includes(id)) checks.push("themes")
  return checks
}
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex")
function requireValue(condition, message) {
  if (!condition) throw new Error(message)
}
const nonempty = (value) => typeof value === "string" && !!value.trim()
const timestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/
const validTime = (start, end) =>
  [start, end].every((value) => typeof value === "string" && timestamp.test(value)) &&
  Date.parse(start) < Date.parse(end) &&
  Date.parse(end) <= Date.now()
function readReceipt(ref, read, description) {
  requireValue(nonempty(ref?.path) && /^[a-f0-9]{64}$/.test(ref.sha256), `${description} reference missing`)
  const bytes = read(ref.path)
  requireValue(bytes?.length > 0 && sha(bytes) === ref.sha256, `${description} missing or altered`)
  return bytes
}
function rejectSimulation(record) {
  requireValue(
    !record.synthetic && !record.mock && !record.simulated && !record.fixture,
    "Simulated evidence is not accepted",
  )
}
function readToolResult(item) {
  if (item.status !== "completed" || item.error || item.result?.isError || item.result?.is_error) return
  const result = item.result
  const payload = result?.structured_content ?? result?.structuredContent
  const text = result?.content?.find((part) => part.type === "text")?.text
  const decoded = text?.trim().startsWith("{") ? JSON.parse(text) : undefined
  // Codex can retain a server's text error without the MCP isError flag.
  // It cannot count toward a required successful lookup.
  if (!payload && !decoded && nonempty(text)) return
  if (payload && decoded)
    requireValue(isDeepStrictEqual(payload, decoded), "Conflicting structured and text MCP results")
  requireValue(payload || decoded, "Completed MCP lookup has no result")
  return payload ?? decoded
}

// Use the verified library build. Never execute the commands or generated code in a receipt.
export async function createCandidateReplay() {
  const { createDocumentation, queryCatalog, validateCatalog } = await import(
    "../../packages/@liquidify/mcp/dist/catalog.js"
  )
  const load = (name) =>
    JSON.parse(readFileSync(new URL(`../../packages/@liquidify/mcp/dist/${name}.json`, import.meta.url)))
  const full = validateCatalog(load("catalog"))
  const tokens = validateCatalog(full.filter((m) => m.package.name === "@liquidify/tokens"))
  const snapshot = load("documentation")
  const docs = new Map([full, tokens].map((catalog) => [catalog, createDocumentation(catalog, snapshot)]))
  for (const store of docs.values()) requireValue(store.status === "matched", "Stale MCP documentation")
  return (id, tool, args) => {
    const catalog = id === "partial-install" ? tokens : full
    return queryCatalog(catalog, tool, args, docs.get(catalog))
  }
}

function verifyToolResults(events, id, expected, candidate, replay) {
  const calls = events.filter((e) => e.item?.type === "mcp_tool_call" && e.item.server === "liquidify")
  if (id === "skill-trigger-negative") {
    requireValue(!calls.length, `${id} triggered Liquidify`)
    return
  }
  const tools = new Set()
  const translated = new Set()
  let fallback = false
  for (const { type, item } of calls) {
    if (type !== "item.completed") continue
    // Codex exposes resource discovery as built-in calls under the same server name.
    if (["list_mcp_resources", "list_mcp_resource_templates", "read_mcp_resource"].includes(item.tool)) continue
    const result = readToolResult(item)
    if (!result) continue
    requireValue(id !== "package-mismatch", "Unexpected successful Liquidify query on the broken installation")
    const { provenance, data } = result
    requireValue(
      result.schemaVersion === 3 &&
        data &&
        Array.isArray(provenance) &&
        provenance.length === Object.keys(expected).length &&
        provenance.every((m) => m.version === candidate.version) &&
        isDeepStrictEqual(Object.fromEntries(provenance.map((m) => [m.name, m.fingerprint])), expected),
      `${id} wrong MCP response provenance`,
    )
    const args = item.arguments
    requireValue(args && typeof args === "object" && !Array.isArray(args), `${id} missing tool arguments`)
    const actual = replay(id, item.tool, args)
    requireValue(isDeepStrictEqual(result, actual), `${id} ${item.tool} response differs from the release candidate`)
    const documents = item.tool === "get_doc" ? [data] : item.tool === "search_docs" ? data.items : []
    for (const doc of documents) {
      if (doc.id.startsWith("/docs/")) {
        requireValue(
          doc.revision === candidate.documentation && doc.version === candidate.version,
          `${id} stale guidance in trace`,
        )
      }
      if (item.tool === "get_doc") {
        if (
          doc.fallback === true &&
          doc.locale === "en" &&
          locales.includes(doc.requestedLocale) &&
          doc.requestedLocale !== "en"
        )
          fallback = true
        if (
          doc.id.startsWith("/docs/") &&
          doc.fallback === false &&
          doc.locale === doc.requestedLocale &&
          nonempty(doc.content)
        )
          translated.add(doc.locale)
      }
    }
    if (item.tool === "get_tokens" && !data.items?.some((token) => nonempty(token.name))) continue
    if (item.tool === "get_component" && !nonempty(data.slug)) continue
    if (item.tool === "get_example" && (!nonempty(data.id) || !nonempty(data.code))) continue
    tools.add(item.tool)
  }
  // A missing package can prevent startup before the client can call any tools.
  if (id === "package-mismatch") return
  const required =
    id === "discovery"
      ? ["get_component", "get_doc", "get_example"]
      : id === "multilingual"
        ? ["get_doc"]
        : id === "partial-install" || id === "token-theme"
          ? ["get_tokens"]
          : ["get_component"]
  for (const tool of required) requireValue(tools.has(tool), `${id} missing a successful ${tool} result`)
  if (id === "multilingual")
    requireValue(
      fallback && locales.every((locale) => translated.has(locale)),
      "Missing language or fallback in Codex trace",
    )
}

function readRun(bytes, id, threads, status) {
  const events = bytes
    .toString()
    .trim()
    .split(/\r?\n/)
    .map((line) => JSON.parse(line))
  for (const event of events) {
    rejectSimulation(event)
    if (event.item) rejectSimulation(event.item)
    if (event.item?.result) rejectSimulation(event.item.result)
  }
  requireValue(events.filter((e) => e.type === "thread.started").length === 1, "Expected one Codex thread")
  const thread = events.find((e) => e.type === "thread.started")?.thread_id
  requireValue(nonempty(thread) && !threads.has(thread), `${id} missing or reused thread`)
  threads.add(thread)
  requireValue(events[0].type === "thread.started", `${id} events before thread start`)
  // A prior attempt can fail at the model, build or browser stage. Preserve it
  // even when it could not produce a complete turn.
  if (status === "failed") {
    requireValue(
      events.some((e) => ["error", "turn.failed", "turn.completed"].includes(e.type)),
      `${id} missing attempt outcome`,
    )
    return events
  }
  const end = events.at(-1)
  requireValue(
    end.type === "turn.completed" &&
      Number.isSafeInteger(end.usage?.output_tokens) &&
      end.usage.output_tokens > 0 &&
      !events.some((e) => e.type === "turn.failed"),
    `${id} incomplete Codex trace`,
  )
  return events
}
export function validateReleaseEvidence(evidence, candidate, read, replay) {
  requireValue(typeof replay === "function", "Missing candidate replay")
  rejectSimulation(evidence)
  requireValue(evidence.schemaVersion === 2 && evidence.kind === "codex-exec", "Expected schema 2 real Codex evidence")
  requireValue(
    Array.isArray(evidence.clients) && evidence.clients.length === 1 && evidence.clients[0].client === "Codex",
    "Exactly one Codex evaluation is required",
  )
  const client = evidence.clients[0]
  rejectSimulation(client)
  requireValue(
    [client.version, client.model].every(nonempty) && validTime(client.startedAt, client.finishedAt),
    "Invalid client, model or timestamps",
  )
  requireValue(isDeepStrictEqual(evidence.candidate, candidate), "Stale release candidate or documentation revision")
  requireValue(
    packages.every((name) => /^[a-f0-9]{64}$/.test(candidate.tarballs[name])),
    "Missing packed artifacts",
  )
  requireValue(
    Array.isArray(client.scenarios) && client.scenarios.length === scenarios.length,
    "Expected 20 Codex scenarios",
  )
  const threads = new Set()
  for (const id of scenarios) {
    const records = client.scenarios.filter((s) => s.id === id)
    requireValue(records.length === 1, `Missing or duplicate scenario ${id}`)
    const record = records[0]
    rejectSimulation(record)
    const expected =
      id === "partial-install"
        ? { "@liquidify/tokens": candidate.fingerprints["@liquidify/tokens"] }
        : candidate.fingerprints
    requireValue(isDeepStrictEqual(record.fingerprints, expected), `${id} stale or missing fingerprints`)
    requireValue(
      record.status === "passed" && nonempty(record.prompt) && Array.isArray(record.reruns),
      `${id} missing outcome, prompt or reruns`,
    )
    requireValue(
      requiredChecks(id).every((check) => record.checks?.[check] === "passed"),
      `${id} missing observable results`,
    )
    requireValue(Array.isArray(record.traces) && record.traces.length > 0, `${id} missing traces`)
    const [trace] = record.traces.map((ref) => readReceipt(ref, read, `${id} trace`))
    const events = readRun(trace, id, threads, record.status)
    verifyToolResults(events, id, expected, candidate, replay)
    const report = JSON.parse(readReceipt(record.report, read, `${id} report`).toString())
    rejectSimulation(report)
    requireValue(
      report.scenario === id &&
        isDeepStrictEqual(report.candidate, candidate) &&
        report.client === client.client &&
        report.version === client.version &&
        report.model === client.model &&
        validTime(report.startedAt, report.finishedAt) &&
        Date.parse(report.startedAt) >= Date.parse(client.startedAt) &&
        Date.parse(report.finishedAt) <= Date.parse(client.finishedAt) &&
        report.trace === record.traces[0].sha256 &&
        report.prompt === sha(record.prompt) &&
        requiredChecks(id).every((check) => nonempty(report.observations?.[check])),
      `${id} incomplete evidence report`,
    )
    if (!controls.has(id))
      requireValue(Array.isArray(record.artifacts) && record.artifacts.length > 0, `${id} missing generated artifacts`)
    const artifacts = record.artifacts ?? []
    requireValue(
      Array.isArray(artifacts) && isDeepStrictEqual(report.artifacts ?? [], artifacts),
      `${id} artifacts differ from report`,
    )
    requireValue(new Set(artifacts.map((ref) => ref.path)).size === artifacts.length, `${id} duplicate artifact`)
    for (const ref of artifacts) readReceipt(ref, read, `${id} artifact`)
    for (const previous of record.reruns) {
      requireValue(
        ["failed", "passed"].includes(previous.status) && nonempty(previous.reason),
        `${id} incomplete rerun history`,
      )
      rejectSimulation(previous)
      readRun(readReceipt(previous.trace, read, `${id} previous trace`), id, threads, previous.status)
    }
  }
}

export function runtimeIdentity(metadata, version) {
  const { fingerprint, ...payload } = metadata
  requireValue(
    payload.package.version === version && sha(JSON.stringify(payload)) === fingerprint,
    "Stale runtime metadata",
  )
  return [payload.package.name, fingerprint]
}
function candidateFor(root, library, website) {
  const { version } = JSON.parse(readFileSync(resolve(library, "packages/@liquidify/mcp/package.json")))
  requireValue(version === "0.1.0", "Expected the final 0.1.0 MCP candidate")
  const tarballs = {},
    fingerprints = {}
  const packed = (path, name) => execFileSync("tar", ["-xOf", path, `package/${name}`], { maxBuffer: 64 * 1024 * 1024 })
  for (const name of packages) {
    const path = resolve(root, "packs", `${name.slice(1).replace("/", "-")}-${version}.tgz`)
    tarballs[name] = sha(readFileSync(path))
    const manifest = JSON.parse(packed(path, "package.json"))
    requireValue(manifest.name === name && manifest.version === version, `Wrong tarball identity for ${name}`)
    if (name !== "@liquidify/mcp") {
      const [identity, fingerprint] = runtimeIdentity(JSON.parse(packed(path, "dist/metadata.json")), version)
      requireValue(identity === name, "Incorrect packed metadata identity")
      fingerprints[name] = fingerprint
    } else {
      for (const target of [
        "dist/cli.js",
        "dist/server.js",
        "dist/catalog.js",
        "dist/catalog.json",
        "dist/documentation.json",
        "skills/liquidify-builder/SKILL.md",
        "skills/liquidify-builder/references/composition.md",
      ]) {
        const digest = sha(packed(path, target))
        for (const root of [resolve(library, "packages/@liquidify/mcp"), resolve(website, "vendor/@liquidify/mcp")]) {
          requireValue(digest === sha(readFileSync(resolve(root, target))), `Mismatched packed or website ${target}`)
        }
      }
    }
  }
  const dist = resolve(library, "packages/@liquidify/mcp/dist")
  for (const path of [resolve(dist, "catalog.json"), resolve(website, ".generated/package-metadata.json")]) {
    const metadata = JSON.parse(readFileSync(path))
    requireValue(
      metadata.length === 4 &&
        isDeepStrictEqual(fingerprints, Object.fromEntries(metadata.map((m) => runtimeIdentity(m, version)))),
      "Mismatched runtime fingerprints",
    )
  }
  const documentation = JSON.parse(readFileSync(resolve(dist, "documentation.json"))).revision
  execFileSync(process.execPath, ["scripts/export-mcp-docs.mjs", resolve(dist, "documentation.json"), "--check"], {
    cwd: website,
  })
  const revision = (cwd) => execFileSync("git", ["rev-parse", "HEAD"], { cwd, encoding: "utf8" }).trim()
  return { version, library: revision(library), website: revision(website), documentation, tarballs, fingerprints }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const preflight = process.argv[2] === "--preflight"
    const file = preflight ? undefined : realpathSync(process.argv[2] ?? "release-evidence.json")
    if (preflight) requireValue(nonempty(process.argv[3]), "Expected --preflight <evidence-directory> [website]")
    const root = preflight ? realpathSync(process.argv[3]) : dirname(file)
    const library = fileURLToPath(new URL("../../", import.meta.url))
    const website = resolve(process.argv[preflight ? 4 : 3] ?? resolve(library, "../liquidify-page"))
    const evidence = file && JSON.parse(readFileSync(file))
    if (!preflight)
      requireValue(evidence.schemaVersion === 2, "Unsupported release evidence schema. Rerun all 20 scenarios.")
    const candidate = candidateFor(root, library, website)
    const replay = await createCandidateReplay()
    if (preflight) {
      console.log(JSON.stringify({ stage: "preflight", candidate }))
    } else {
      validateReleaseEvidence(
        evidence,
        candidate,
        (path) => {
          const actual = realpathSync(resolve(root, path))
          const rel = relative(root, actual)
          requireValue(
            !isAbsolute(path) && !isAbsolute(rel) && rel !== ".." && !rel.startsWith(`..${sep}`),
            "Evidence path escapes receipt directory",
          )
          return readFileSync(actual)
        },
        replay,
      )
      console.log(JSON.stringify({ passed: true, candidate }))
    }
  } catch (error) {
    console.error(JSON.stringify({ passed: false, error: error.message }))
    process.exitCode = 1
  }
}
