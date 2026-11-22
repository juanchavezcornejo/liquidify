import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { resolve } from "node:path"
import { test } from "node:test"
import { resolveResearch } from "./template/sources.mjs"

// The transport is stubbed; live official retrieval is exercised separately.
test("source commands separate retrieval, reading and explicit section review; failed refresh preserves known evidence", async () => {
  const dir = await mkdtemp("/tmp/liquidify-source-command-"),
    docs = resolve(dir, "docs/component-documentation")
  try {
    await mkdir(docs, { recursive: true })
    for (const name of ["sources.schema.json", "template.schema.json", "template-bundle.schema.json"])
      await cp(resolve("docs/component-documentation", name), resolve(docs, name))
    const catalog = resolve(docs, "sources.json")
    await writeFile(catalog, JSON.stringify({ schemaVersion: 1, sources: [] }))
    const hook = resolve(dir, "transport.mjs")
    await writeFile(
      hook,
      "globalThis.fetch=async()=>{if(process.env.SOURCE_TEST_FAIL)throw Error('Test transport unavailable');return new Response('# Test guidance\\n\\n## Best practices\\n\\nRead this selected guidance.\\n\\n## Other section\\n\\nNot selected.\\n')}\n",
    )
    const run = (args, extra = {}) =>
      spawnSync(process.execPath, ["--import", hook, resolve("scripts/documentation/sources-cli.mjs"), ...args], {
        encoding: "utf8",
        env: { ...process.env, LIQUIDIFY_DOCS_ROOT: dir, ...extra },
      })
    let result = run([
      "fetch",
      "apple-test",
      "--url",
      "https://developer.apple.com/design/human-interface-guidelines/test",
      "--kind",
      "apple-hig",
    ])
    assert.equal(result.status, 0, result.stderr)
    let source = JSON.parse(await readFile(catalog, "utf8")).sources[0]
    assert.equal(source.review, undefined)
    result = run(["read", "apple-test", "--heading", "Best practices"])
    assert.equal(result.status, 0, result.stderr)
    assert.match(result.stdout, /Read this selected guidance/)
    assert.doesNotMatch(result.stdout, /Not selected/)
    result = run(["review", "apple-test", "--heading", "Best practices"])
    assert.equal(result.status, 1)
    result = run(["review", "apple-test", "--heading", "Best practices", "--reviewer", "Fixture reviewer"])
    assert.equal(result.status, 0, result.stderr)
    source = JSON.parse(await readFile(catalog, "utf8")).sources[0]
    assert.equal(source.review.sha256, source.sha256)
    result = run(["fetch", "apple-test", "--refresh"], { SOURCE_TEST_FAIL: "1" })
    assert.equal(result.status, 1)
    const after = JSON.parse(await readFile(catalog, "utf8"))
    assert.equal(after.sources[0].status, "unavailable")
    assert.equal(after.sources[0].sha256, source.sha256)
    assert.deepEqual(after.sources[0].headings, source.headings)
    const resolved = resolveResearch(
      {
        related: [
          {
            sourceId: "apple-test",
            relationship: "direct",
            rationale: "Test",
            adaptation: "Web",
            headings: ["Best practices"],
          },
        ],
      },
      after,
    )
    assert.match(resolved.diagnostics.join(), /official source is unavailable/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
