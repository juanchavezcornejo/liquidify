import { createHash } from "node:crypto"
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, expect, it } from "vitest"
import { loadCatalog } from "../src/load.js"

const temporary: string[] = []
afterEach(async () => {
  await Promise.all(temporary.splice(0).map((p) => rm(p, { recursive: true, force: true })))
})
const hash = (s: string) => createHash("sha256").update(s).digest("hex")
async function fixture(change?: (m: { package: { version: string }; artifacts: Record<string, string> }) => void) {
  const project = await mkdtemp(join(tmpdir(), "lq-load-"))
  temporary.push(project)
  await writeFile(join(project, "package.json"), '{"private":true}')
  for (const name of ["tokens", "motion", "glass", "react"]) {
    const root = join(project, "node_modules/@liquidify", name)
    await mkdir(join(root, "dist"), { recursive: true })
    const m = JSON.parse(await readFile(new URL(`../../${name}/dist/metadata.json`, import.meta.url), "utf8"))
    const version = m.package.version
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
        version,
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
  for (const name of ["tokens", "motion", "glass"])
    await rename(join(project, "node_modules/@liquidify", name), join(nested, name))
  expect(await loadCatalog({ project })).toHaveLength(4)
})
it("does not substitute a transitive package for an explicitly declared broken package", async () => {
  const project = await fixture()
  const nested = join(project, "node_modules/@liquidify/react/node_modules/@liquidify")
  await mkdir(nested, { recursive: true })
  await rename(join(project, "node_modules/@liquidify/tokens"), join(nested, "tokens"))
  const broken = join(project, "node_modules/@liquidify/tokens")
  await mkdir(broken)
  const manifest = JSON.parse(await readFile(join(nested, "tokens/package.json"), "utf8"))
  await writeFile(join(broken, "package.json"), JSON.stringify({ ...manifest, exports: {} }))
  await writeFile(
    join(project, "package.json"),
    JSON.stringify({ dependencies: { "@liquidify/tokens": manifest.version } }),
  )
  await expect(loadCatalog({ project })).rejects.toThrow(/unavailable/)
})

it.each([["tokens"], ["motion"], ["tokens", "motion", "glass"]])(
  "loads a valid subset starting with %s",
  async (...names) => {
    const project = await fixture()
    for (const name of ["tokens", "motion", "glass", "react"]) {
      if (!names.includes(name)) await rm(join(project, "node_modules/@liquidify", name), { recursive: true })
    }
    const catalog = await loadCatalog({ project })
    expect(catalog.map((m) => m.package.name)).toEqual(names.map((n) => `@liquidify/${n}`))
  },
)
it("explains how to start an empty project", async () => {
  const project = await fixture()
  await rm(join(project, "node_modules"), { recursive: true })
  await expect(loadCatalog({ project })).rejects.toThrow(/No Liquidify.*install.*--bundled/i)
})
it("does not ignore a declared missing package even with valid siblings", async () => {
  const project = await fixture()
  await writeFile(join(project, "package.json"), JSON.stringify({ devDependencies: { "@liquidify/react": "*" } }))
  await rm(join(project, "node_modules/@liquidify/react"), { recursive: true })
  await expect(loadCatalog({ project })).rejects.toThrow(/@liquidify\/react.*unavailable/)
})
const optionalPeer = {
  peerDependencies: { "@liquidify/react": "*" },
  peerDependenciesMeta: { "@liquidify/react": { optional: true } },
}
const optionalReact = { optionalDependencies: { "@liquidify/react": "*" } }

it.each([
  ["optional dependency", optionalReact],
  ["optional peer", optionalPeer],
  ["optional dependency overriding a dependency", { dependencies: { "@liquidify/react": "*" }, ...optionalReact }],
] as const)("loads Tokens when an absent React package is an %s", async (_, manifest) => {
  const project = await fixture()
  await writeFile(join(project, "package.json"), JSON.stringify(manifest))
  for (const name of ["react", "motion", "glass"])
    await rm(join(project, "node_modules/@liquidify", name), { recursive: true })
  const catalog = await loadCatalog({ project })
  expect(catalog.map((m) => m.package.name)).toEqual(["@liquidify/tokens"])
})

it.each([
  ["required peer", { peerDependencies: { "@liquidify/react": "*" } }],
  ["dependency with an optional peer", { ...optionalPeer, dependencies: { "@liquidify/react": "*" } }],
  ["dev dependency with an optional peer", { ...optionalPeer, devDependencies: { "@liquidify/react": "*" } }],
] as const)("still requires React as a %s", async (_, manifest) => {
  const project = await fixture()
  await writeFile(join(project, "package.json"), JSON.stringify(manifest))
  await rm(join(project, "node_modules/@liquidify/react"), { recursive: true })
  await expect(loadCatalog({ project })).rejects.toThrow(/@liquidify\/react.*unavailable/)
})

it("discovers a hoisted optional peer and rejects corrupt metadata when present", async () => {
  const root = await fixture()
  const project = join(root, "app")
  await mkdir(project)
  await writeFile(join(project, "package.json"), JSON.stringify(optionalPeer))
  const catalog = await loadCatalog({ project })
  expect(catalog.map((m) => m.package.name)).toEqual(["@liquidify/react"])
  const file = join(root, "node_modules/@liquidify/react/dist/metadata.json")
  const metadata = JSON.parse(await readFile(file, "utf8"))
  await writeFile(file, JSON.stringify({ ...metadata, fingerprint: "0".repeat(64) }))
  await expect(loadCatalog({ project })).rejects.toThrow(/fingerprint mismatch/)
})

it("rejects escaped metadata and artifacts through symlinks", async () => {
  const { symlink } = await import("node:fs/promises")
  for (const name of ["metadata.json", "test.js"]) {
    const project = await fixture()
    const file = join(project, "node_modules/@liquidify/react/dist", name)
    const outside = join(project, name)
    await rename(file, outside)
    await symlink(outside, file)
    await expect(loadCatalog({ project })).rejects.toThrow(/escapes/)
  }
})

it("surfaces inaccessible package paths rather than treating them as absent", async () => {
  const project = await fixture()
  const dir = join(project, "node_modules/@liquidify")
  await rm(dir, { recursive: true })
  await writeFile(dir, "invalid")
  await expect(loadCatalog({ project })).rejects.toMatchObject({ code: "ENOTDIR" })
})
it("resolves hoisted dependencies, deduplicates identical copies and rejects conflicting copies", async () => {
  const { cp } = await import("node:fs/promises")
  const project = await fixture()
  const base = join(project, "node_modules/@liquidify")
  const tokens = join(base, "tokens")
  const tokenDoc = JSON.parse(await readFile(join(tokens, "dist/metadata.json"), "utf8"))
  const react = join(base, "react")
  const manifest = join(react, "dist/metadata.json")
  const metadata = JSON.parse(await readFile(manifest, "utf8"))
  delete metadata.fingerprint
  metadata.dependencies = {
    "@liquidify/tokens": { version: tokenDoc.package.version, fingerprint: tokenDoc.fingerprint },
  }
  await writeFile(manifest, JSON.stringify({ ...metadata, fingerprint: hash(JSON.stringify(metadata)) }))
  const before = await readFile(manifest)
  expect(await loadCatalog({ project })).toHaveLength(4)
  const nested = join(react, "node_modules/@liquidify/tokens")
  await cp(tokens, nested, { recursive: true })
  expect(await loadCatalog({ project })).toHaveLength(4)
  expect((await readFile(manifest)).equals(before)).toBe(true)
  delete tokenDoc.fingerprint
  tokenDoc.package.summary = "Different build"
  await writeFile(
    join(nested, "dist/metadata.json"),
    JSON.stringify({ ...tokenDoc, fingerprint: hash(JSON.stringify(tokenDoc)) }),
  )
  await expect(loadCatalog({ project })).rejects.toThrow(/Incompatible @liquidify\/tokens/)
})
