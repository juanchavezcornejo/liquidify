import assert from "node:assert/strict"
import { cp, mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { dirname, resolve } from "node:path"
import { test } from "node:test"
import { fileURLToPath } from "node:url"
import { contentFingerprint, figureFingerprint, json, readJson, resolvePage, schemas } from "./build.mjs"
import { compileExamples } from "./examples.mjs"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..")
test("isolated authoring exercise: Text becomes ready using JSON and source, without a renderer change", async () => {
  const dir = await mkdtemp(resolve(tmpdir(), "liquidify-authoring-"))
  try {
    await symlink(resolve(root, "packages"), resolve(dir, "packages"), "dir")
    await symlink(resolve(root, "node_modules"), resolve(dir, "node_modules"), "dir")
    await mkdir(resolve(dir, "docs/components/text/documentation/examples"), { recursive: true })
    await cp(resolve(root, "docs/component-documentation"), resolve(dir, "docs/component-documentation"), {
      recursive: true,
    })
    const payload = await readJson(resolve(root, "packages/@liquidify/react/dist/metadata.json")),
      component = payload.components.find((c) => c.slug === "text")
    const page = {
      $schema: "../../../component-documentation/page.schema.json",
      schemaVersion: 3,
      slug: "text",
      title: "Text",
      summary: "Present a short passage of text.",
      status: "draft",
      sections: [
        { id: "usage", title: "Usage", kind: "usage", blocks: [{ kind: "example", id: "basic" }] },
        {
          id: "accessibility",
          title: "Accessibility",
          kind: "accessibility",
          blocks: [{ kind: "prose", text: "Choose a semantic element for the text’s purpose." }],
        },
        {
          id: "api-reference",
          title: "API reference",
          kind: "api",
          blocks: [{ kind: "reference", reference: "props" }],
        },
        {
          id: "related",
          title: "Related guidance",
          kind: "related",
          blocks: [{ kind: "reference", reference: "related" }],
        },
      ],
      examples: [
        {
          id: "basic",
          title: "A paragraph",
          description: "Use a paragraph for a standalone passage.",
          source: "examples/basic.tsx",
        },
      ],
      figures: [],
      props: [{ name: "children" }, { name: "as" }],
      tokens: [],
      related: [{ title: "Button", href: "/docs/building-blocks/components/button" }],
    }
    const path = resolve(dir, "docs/components/text/documentation/page.json")
    await writeFile(path, json(page))
    await writeFile(
      resolve(dirname(path), "examples/basic.tsx"),
      'import {Text} from "@liquidify/react"; export default function Example(){return <div data-doc-example><Text as="p">Your changes are saved.</Text></div>}',
    )
    await compileExamples(dir, payload, component, page)
    const validation = await schemas(dir)
    const { bundle } = await resolvePage(dir, payload, component, validation, new Map())
    assert.deepEqual(bundle.diagnostics, [
      "Editorial review required: review prose, examples and figures against current evidence",
    ])
    // This concise fixture's prose and lack of a redundant image are reviewed here.
    page.review = {
      reviewer: "isolated authoring exercise",
      reviewedAt: "2026-11-20",
      evidence: bundle.evidence.fingerprint,
      content: contentFingerprint(page),
      figures: figureFingerprint(bundle.figures),
    }
    page.status = "ready"
    await writeFile(path, json(page))
    const result = (await resolvePage(dir, payload, component, validation, new Map())).bundle
    assert.equal(result.page.status, "ready")
    assert.deepEqual(result.diagnostics, [])
    assert.ok(result.examples.basic.preview)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
