import { appendFileSync, readFileSync } from "node:fs"
import { pathToFileURL } from "node:url"

const broad = "full run or shared/unknown input"
const baseline = ["build", "structural", "commit-lint"]
const optional = ["verify", "checks-self-test", "api", "mcp", "publishable-artifact", "consumers", "theme"]
const jobs = [...baseline, ...optional]

export function select(files, { tier, full, draft }) {
  const reasons = {}
  const add = (job, why) => {
    reasons[job] ??= why
  }
  for (const job of baseline) add(job, "baseline")
  const any = (pattern) => files.some((file) => pattern.test(file))
  const shared =
    any(/^packages\/@liquidify\/react\/src\/(?!components\/|entries\/)/) ||
    full ||
    tier === "major" ||
    !files.length ||
    files.some(
      (file) =>
        !/^(?:packages\/@liquidify\/(?:react|motion|glass|tokens|mcp)\/|docs\/|\.changeset\/|README\.md$|scripts\/(?:checks\/|lib\/|test_[^/]+\.py$|check\.py$|requirements\.txt$))/.test(
          file,
        ),
    )
  const runtime = any(/^packages\/@liquidify\/(?:react|motion|glass|tokens)\//)
  const contract =
    any(/^packages\/@liquidify\/[^/]+\/(?:api-snapshot\.json|turbo\.json|vitest\.|tsup\.|scripts\/)/) ||
    tier === "minor" ||
    any(
      /(?:^|\/)(?:package\.json$|tsconfig[^/]*\.json$|entries\/|index\.[cm]?tsx?$|metadata\/|documentation\/|exports?\/|dist\/|build\.|tsup\.)/,
    )
  const appearance = any(
    /(?:\.(?:css|scss)$|\/(?:glass|tokens|theme|providers?|styles?|portal|color|scheme|material|overlay)[^/]*\/|\/(?:theme|portal|provider|color|scheme|material|overlay)[^/]*\.)/i,
  )
  const mcp = any(/^packages\/@liquidify\/mcp\//)
  const docs = any(/^(?:README\.md|docs\/)/)
  const checker = any(/^scripts\//)
  if (!draft) {
    if (shared) for (const job of optional) add(job, broad)
    if (checker) add("checks-self-test", "checker or dependency")
    if (runtime || contract || docs || mcp) add("api", "public source, documentation or contract")
    if (contract || mcp) add("mcp", "MCP or package contract")
    if (contract || mcp || appearance || any(/\/(?:sidebar|figure)[^/]*[/.]/i)) {
      add("consumers", "package, appearance or packed fixture contract")
    }
    if (appearance || contract) add("theme", "theme or public contract")
    if (reasons.consumers || reasons.theme) add("publishable-artifact", "packed consumers")
    if (runtime || mcp || checker || contract) add("verify", "package or policy checks")
    if (docs) add("verify", "documentation checks")
  }
  return reasons
}

export function failures(plan, needs) {
  const failed = []
  if (needs.plan?.result !== "success") failed.push("plan")
  for (const job of jobs) {
    const selected = Object.hasOwn(plan, job)
    if ((!selected && baseline.includes(job)) || needs[job]?.result !== (selected ? "success" : "skipped"))
      failed.push(job)
  }
  return failed
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const env = process.env
  if (process.argv[2] === "gate") {
    const failed = failures(JSON.parse(env.PLAN), JSON.parse(env.NEEDS))
    if (failed.length) throw new Error("Missing or unexpected CI results: " + failed.join(", "))
  } else {
    const files = JSON.parse(readFileSync(env.FILES))
    if (env.SHADOW === "true") {
      const projected = select(files, { full: JSON.parse(env.UNSAFE), draft: env.PR_DRAFT === "true", tier: env.TIER })
      appendFileSync(env.GITHUB_STEP_SUMMARY, "Scoped projection: " + Object.keys(projected).join(", ") + "\n\n")
    }
    const reasons = select(files, {
      full: JSON.parse(env.FULL),
      draft: JSON.parse(env.DRAFT),
      tier: env.TIER,
    })
    appendFileSync(env.GITHUB_OUTPUT, "docs_only=" + (reasons.verify === "documentation checks") + "\n")
    appendFileSync(env.GITHUB_OUTPUT, "all_packages=" + (reasons.verify === broad) + "\n")
    appendFileSync(env.GITHUB_OUTPUT, "jobs=" + JSON.stringify(reasons) + "\n")
    appendFileSync(
      env.GITHUB_STEP_SUMMARY,
      jobs
        .map(
          (job) =>
            "- " +
            job +
            " — " +
            (reasons[job] ?? (env.DRAFT === "true" ? "skipped on draft" : "skipped, no matching inputs")),
        )
        .join("\n") + "\n",
    )
  }
}
