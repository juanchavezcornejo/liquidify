import { it, expect, afterEach } from "vitest"
import { mkdtemp, mkdir, readFile, writeFile, rm, rename } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { createHash } from "node:crypto"
import { loadCatalog } from "../src/load.js"
const temporary: string[] = []
afterEach(async () => {
  await Promise.all(temporary.splice(0).map((p) => rm(p, { recursive: true, force: true })))
})
const hash = (s: string) => createHash("sha256").update(s).digest("hex")
async function fixture(change?: (m: any) => void) {
  const project = await mkdtemp(join(tmpdir(), "lq-load-"))
  temporary.push(project)
  await writeFile(join(project, "package.json"), '{"private":true}')
  for (const name of ["tokens", "motion", "glass", "react"]) {
    const root = join(project, "node_modules/@liquidify", name)
    await mkdir(join(root, "dist"), { recursive: true })
    const m = JSON.parse(await readFile(new URL(`../../${name}/dist/metadata.json`, import.meta.url), "utf8"))
    delete m.fingerprint
    m.dependencies = {}
    m.artifacts = { "dist/test.js": hash('throw new Error("Consumer code must not execute")') }
    if (name === "react") change?.(m)
    const fingerprint = hash(JSON.stringify(m))
    await writeFile(join(root, "dist/test.js"), 'throw new Error("Consumer code must not execute")')
    await writeFile(join(root, "dist/metadata.json"), JSON.stringify({ ...m, fingerprint }))
    await writeFile(
      join(root, "package.json"),
      JSON.stringify({
        name: `@liquidify/${name}`,
        version: "0.0.0",
        exports: { "./metadata.json": "./dist/metadata.json" },
      }),
    )
  }
  return project
}
it("loads installed artifacts without executing their code", async () => {
  const project = await fixture()
  expect(await loadCatalog({ project })).toHaveLength(4)
})
it("loads the explicitly bundled snapshot", async () => {
  expect(await loadCatalog({ bundled: true })).toHaveLength(4)
})
it("rejects incompatible CLI selection", async () => {
  await expect(loadCatalog({ project: "/tmp", bundled: true })).rejects.toThrow(/exactly one/)
})
it("rejects missing metadata instead of falling back", async () => {
  const project = await fixture()
  await rm(join(project, "node_modules/@liquidify/react/dist/metadata.json"))
  await expect(loadCatalog({ project })).rejects.toThrow()
})
it("rejects package identity drift", async () => {
  const project = await fixture((m) => (m.package.version = "99"))
  await expect(loadCatalog({ project })).rejects.toThrow(/identity/)
})
it("rejects stale public files", async () => {
  const project = await fixture((m) => (m.artifacts["dist/test.js"] = "a".repeat(64)))
  await expect(loadCatalog({ project })).rejects.toThrow(/Stale/)
})
it("rejects paths outside the installed package", async () => {
  const project = await fixture((m) => (m.artifacts["../../../package.json"] = "a".repeat(64)))
  await expect(loadCatalog({ project })).rejects.toThrow()
})

it("resolves pnpm-style transitive metadata from installed React", async () => {
  const project = await fixture()
  const nested = join(project, "node_modules/@liquidify/react/node_modules/@liquidify")
  await mkdir(nested, { recursive: true })
  for (const name of ["tokens", "motion", "glass"]) await rename(join(project, "node_modules/@liquidify", name), join(nested, name))
  expect(await loadCatalog({ project })).toHaveLength(4)
})
it("does not substitute a transitive package for an explicitly declared broken package", async () => {
  const project = await fixture()
  const nested = join(project, "node_modules/@liquidify/react/node_modules/@liquidify")
  await mkdir(nested, { recursive: true })
  await rename(join(project, "node_modules/@liquidify/tokens"), join(nested, "tokens"))
  const broken = join(project, "node_modules/@liquidify/tokens")
  await mkdir(broken)
  await writeFile(join(broken, "package.json"), JSON.stringify({ name: "@liquidify/tokens", version: "0.0.0", exports: {} }))
  await writeFile(join(project, "package.json"), JSON.stringify({ dependencies: { "@liquidify/tokens": "0.0.0" } }))
  await expect(loadCatalog({ project })).rejects.toThrow(/unavailable/)
})
