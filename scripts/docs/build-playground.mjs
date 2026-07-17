import { spawnSync } from "node:child_process"
import { readFile, writeFile } from "node:fs/promises"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const scriptDirectory = dirname(fileURLToPath(import.meta.url))
const repositoryRoot = resolve(scriptDirectory, "../..")
const playgroundDirectory = resolve(repositoryRoot, "apps/playground")
const defaultOutputDirectory = resolve(repositoryRoot, "apps/site/public/playground")
const outputDirectory = resolve(process.env.LIQUIDIFY_PLAYGROUND_OUTPUT ?? defaultOutputDirectory)

const build = spawnSync(
  "pnpm",
  [
    "exec",
    "storybook",
    "build",
    "--config-dir",
    ".storybook-public",
    "--output-dir",
    outputDirectory,
    "--disable-telemetry",
  ],
  {
    cwd: playgroundDirectory,
    env: { ...process.env, NODE_ENV: "production" },
    stdio: "inherit",
  },
)

if (build.error !== undefined) throw build.error
if (build.status !== 0) process.exit(build.status ?? 1)

const indexPath = resolve(outputDirectory, "index.json")
const storyIndex = JSON.parse(await readFile(indexPath, "utf8"))
const entries = Object.values(storyIndex.entries ?? {})

if (entries.length === 0) {
  throw new Error("Public Storybook contains no stories; refusing to publish an empty playground.")
}

// biome-ignore lint/complexity/useRegexLiterals: a RegExp string avoids the linter conflict around an escaped `/` inside a literal character class.
const forbidden = new RegExp(
  "(^|[/._ -])(internal|fidelity|reference|__screenshots__|__tests__|__e2e__)([/._ -]|$)",
  "i",
)
const violations = entries.filter((entry) => {
  const tags = Array.isArray(entry.tags) ? entry.tags.join(" ") : ""
  return forbidden.test(`${entry.title ?? ""} ${entry.name ?? ""} ${entry.importPath ?? ""} ${tags}`)
})

if (violations.length > 0) {
  const details = violations
    .map((entry) => `- ${entry.id ?? "unknown"}: ${entry.title ?? "untitled"} (${entry.importPath ?? "unknown path"})`)
    .join("\n")
  throw new Error(`Public Storybook contains private/internal entries:\n${details}`)
}

// Storybook writes wall-clock and per-machine install timestamps into this
// otherwise static diagnostics file. They have no runtime meaning, so
// normalize them to keep identical source builds byte-for-byte reproducible.
const projectPath = resolve(outputDirectory, "project.json")
const project = JSON.parse(await readFile(projectPath, "utf8"))
project.generatedAt = 0
project.userSince = 0
await writeFile(projectPath, `${JSON.stringify(project)}\n`, "utf8")

const revision =
  process.env.VERCEL_GIT_COMMIT_SHA ??
  process.env.GITHUB_SHA ??
  spawnSync("git", ["rev-parse", "HEAD"], { cwd: repositoryRoot, encoding: "utf8" }).stdout.trim()

const metadata = {
  schemaVersion: 1,
  surface: "@liquidify/playground",
  visibility: "public",
  basePath: "/playground/",
  sourceRevision: revision || "unknown",
  storyCount: entries.length,
}

await writeFile(resolve(outputDirectory, "liquidify-build.json"), `${JSON.stringify(metadata, null, 2)}\n`, "utf8")
console.log(`Public Storybook verified: ${entries.length} entries -> ${outputDirectory}`)
