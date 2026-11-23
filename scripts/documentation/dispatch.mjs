// Preserve every legacy command without --template.
const { readFile } = await import("node:fs/promises")
const manifest = JSON.parse(
  await readFile(new URL("../../packages/@liquidify/react/package.json", import.meta.url), "utf8"),
)
const canonicalTemplate = manifest.exports[`./documentation/${process.argv[3]}.json`]?.includes("/templates/")
if (process.argv.includes("--template") || (canonicalTemplate && process.argv[2] !== "build")) {
  const { runTemplateCli } = await import("./template/cli.mjs")
  await runTemplateCli(process.argv.slice(2))
} else if (process.argv[2] === "build") {
  const { spawnSync } = await import("node:child_process")
  const result = spawnSync(
    "pnpm",
    ["exec", "tsx", "scripts/metadata/generate.mts", "react", ...process.argv.slice(3)],
    { stdio: "inherit" },
  )
  process.exitCode = result.status ?? 1
} else await import("./cli.mjs")
