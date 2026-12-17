import { execFileSync } from "node:child_process"
import { appendFileSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { pathToFileURL } from "node:url"

const levels = ["none", "patch", "minor", "major"]
export const note = /^\.changeset\/(?!README\.md$)[a-zA-Z0-9_-]+\.md$/
export const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 })
export function manifests() {
  const root = JSON.parse(readFileSync("package.json"))
  return root.name === "@liquidify/page"
    ? { [root.name]: "package.json" }
    : Object.fromEntries(
        git("ls-files", "packages/@liquidify/*/package.json")
          .trim()
          .split("\n")
          .filter((p) => /^packages\/@liquidify\/[^/]+\/package\.json$/.test(p))
          .map((p) => [JSON.parse(readFileSync(p)), p])
          .filter(([pkg]) => pkg.private !== true)
          .map(([pkg, p]) => [pkg.name, p]),
      )
}

// Accept the canonical Changesets format. Ambiguous YAML never reduces coverage.
export function intent(notes, packages) {
  if (!notes.length) throw Error("Add a new .changeset/<slug>.md with a release tier or an empty header and a reason.")
  const affected = new Set()
  let rank = 0
  for (const source of notes) {
    const parts = source
      .replaceAll("\r\n", "\n")
      .trim()
      .split(/^---[ \t]*$/m)
    if (parts.length !== 3 || parts[0] || !parts[2].trim())
      throw Error("Expected --- delimiters and a summary or no-release reason.")
    const seen = new Set()
    for (const line of parts[1].split("\n").filter((l) => l.trim())) {
      const match = line.trim().match(/^(["']?)(@liquidify\/[\w-]+)\1:\s*(patch|minor|major)$/)
      if (!match || !Object.hasOwn(packages, match[2]) || seen.has(match[2]))
        throw Error("Use one known package per line with patch, minor or major.")
      seen.add(match[2])
      affected.add(match[2])
      rank = Math.max(rank, levels.indexOf(match[3]))
    }
  }
  return { tier: levels[rank], affected }
}
export function bump(version, tier) {
  const index = 3 - levels.indexOf(tier)
  if (index > 2 || !/^\d+\.\d+\.\d+$/.test(version)) throw Error("Expected a stable version and release intent.")
  return version
    .split(".")
    .map((n, i) => (i < index ? n : i === index ? Number(n) + 1 : 0))
    .join(".")
}

function classify(base, head, files) {
  const packages = manifests()
  const added = git("diff", "--no-renames", "--diff-filter=A", "--name-only", "-z", base, head)
    .split("\0")
    .filter((p) => note.test(p))
  const changed = files.filter((p) => note.test(p))
  const read = (ref, p) => git("show", ref + ":" + p)
  if (changed.length !== added.length) {
    // Version preparation consumes all pending notes in one coordinated bump.
    const pending = git("ls-tree", "-r", "-z", "--name-only", base, ".changeset")
      .split("\0")
      .filter((p) => note.test(p))
    if (added.length || !pending.length || pending.some((p) => !changed.includes(p) || git("ls-tree", head, p)))
      throw Error("Add a fresh Changeset instead of editing an existing one.")
    const { tier } = intent(
      pending.map((p) => read(base, p)),
      packages,
    )
    const versions = new Set()
    for (const p of Object.values(packages)) {
      const expected = bump(JSON.parse(read(base, p)).version, tier)
      versions.add(expected)
      if (JSON.parse(read(head, p)).version !== expected)
        throw Error("Check coordinated manifest bumps against consumed Changesets.")
    }
    if (versions.size !== 1) throw Error("Release versions must match.")
    return { tier, release: true }
  }
  const { tier, affected } = intent(
    added.map((p) => read(head, p)),
    packages,
  )
  for (const p of files) {
    const name = p.match(/^packages\/(@liquidify\/[^/]+)\/(?:src\/|package\.json$)/)?.[1]
    if (name && !affected.has(name)) throw Error("Declare each changed public package in a Changeset.")
    if (packages["@liquidify/page"] && tier === "none" && /^(app|components|lib)\/.*\.(tsx?|jsx?|css)$/.test(p))
      throw Error("Declare @liquidify/page for application changes.")
  }
  return { tier, release: false }
}

// Compute once in the full-history checkout so all three gates see the same
// commits. Manual release runs have no push "before" SHA.
export function validationBase(event, env) {
  if (event.pull_request) return git("merge-base", event.pull_request.base.sha, "HEAD").trim()
  if (env.GITHUB_EVENT_NAME === "workflow_dispatch") {
    const upstream = "refs/remotes/origin/" + event.repository.default_branch
    const base = git("merge-base", upstream, "HEAD").trim()
    if (base !== env.GITHUB_SHA) return base
  }
  if (event.before && !/^0+$/.test(event.before)) return event.before
  return git("rev-parse", "HEAD~1").trim()
}

export function plan(event, env) {
  const pr = event.pull_request
  const shadow = env.LQ993_SCOPED !== "true"
  let files = [],
    tier = "none",
    unsafe = true,
    reason = "On-demand full verification",
    warning = ""
  if (pr || env.GITHUB_EVENT_NAME === "push") {
    try {
      const head = pr?.head.sha ?? env.GITHUB_SHA
      const before = pr?.base.sha ?? event.before
      if (![head, before].every((s) => /^[a-f0-9]{40}$/.test(s))) throw Error("Missing comparison SHA.")
      const base = pr ? git("merge-base", before, head).trim() : before
      files = git("diff", "--no-renames", "--name-only", "-z", base, head).split("\0").filter(Boolean)
      if (!files.length || files.some((p) => /[\r\n\uFFFD]/.test(p))) throw Error("Empty or ambiguous diff.")
      const result = classify(base, head, files)
      tier = result.tier
      reason = result.release
        ? "Version preparation"
        : tier === "major"
          ? "Major change"
          : "Declared impact and changed paths"
      unsafe = result.release || tier === "major"
      if (!pr) {
        // A merge may include conflict resolutions not present in the PR.
        const parents = git("show", "-s", "--format=%P", head).trim().split(" ")
        if (parents.length !== 2 || parents[0] !== before || git("diff", "--name-only", parents[1], head)) {
          unsafe = true
          reason = "Push cannot be matched to an unchanged PR tree"
        }
      }
    } catch (error) {
      unsafe = true
      warning =
        error instanceof SyntaxError || error.message.startsWith("Command failed")
          ? "Unable to read comparison."
          : error.message.split("\n")[0]
      reason = "Uncertain impact"
    }
  }
  return {
    files,
    tier,
    shadow,
    unsafe,
    full: shadow || unsafe,
    draft: !shadow && !!pr?.draft,
    warning,
    reason,
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const env = process.env
  const event = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH))
  const { files, reason, warning, ...outputs } = plan(event, env)
  outputs.base = validationBase(event, env)
  const build_id = [env.GITHUB_SHA, env.GITHUB_RUN_ID, env.GITHUB_RUN_ATTEMPT].join("-")
  const path = join(env.RUNNER_TEMP, "impact-files.json")
  writeFileSync(path, JSON.stringify(files))
  for (const [key, value] of Object.entries({ ...outputs, files: path, build_id }))
    appendFileSync(env.GITHUB_OUTPUT, key + "=" + value + "\n")
  if (warning)
    console.log(
      "::warning title=Release intent::" +
        warning.replaceAll("%", "%25") +
        " See .changeset/README.md. Using full coverage when ready.",
    )
  appendFileSync(
    env.GITHUB_STEP_SUMMARY,
    [
      "### Build " + build_id,
      "",
      "Impact **" + outputs.tier + "** across " + files.length + " paths. " + reason + ".",
      outputs.shadow
        ? "Shadow mode keeps full coverage."
        : outputs.draft
          ? "Draft baseline only."
          : "Scoped policy enabled.",
      warning,
      "",
    ].join("\n\n"),
  )
}
