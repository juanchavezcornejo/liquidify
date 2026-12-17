import { spawnSync } from "node:child_process"
import { expect, it } from "vitest"

const cli = new URL("../dist/cli.js", import.meta.url).pathname
it("prints explicit help without starting a protocol session", () => {
  const result = spawnSync(process.execPath, [cli, "--help"], { encoding: "utf8" })
  expect(result.status).toBe(0)
  expect(result.stdout).toContain("--project")
  expect(result.stderr).toBe("")
})
it.each([["--project"], ["--project", "/tmp/liquidify-missing-consumer"]])(
  "keeps startup failures off protocol stdout: %j",
  (...args) => {
    const result = spawnSync(process.execPath, [cli, ...args], { encoding: "utf8" })
    expect(result.status).toBe(1)
    expect(result.stdout).toBe("")
    expect(result.stderr.length).toBeGreaterThan(0)
  },
)
