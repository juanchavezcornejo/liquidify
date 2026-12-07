import { createHash } from "node:crypto"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { dirname, resolve } from "node:path"
import Ajv from "ajv"
import standalone from "ajv/dist/standalone/index.js"
import { build } from "esbuild"
export async function buildDocumentationValidation(root, checking = false) {
  const dir = resolve(root, "docs/component-documentation")
  const ajv = new Ajv({ allErrors: true, strict: true, allowUnionTypes: true, code: { source: true } })
  const schemas = {}
  for (const [key, file] of Object.entries({
    catalog: "sources.schema.json",
    source: "template.schema.json",
    bundle: "template-bundle.schema.json",
    legacySource: "page.schema.json",
    legacyBundle: "bundle.schema.json",
    index: "index.schema.json",
    templateIndex: "template-index.schema.json",
  })) {
    const value = JSON.parse(await readFile(resolve(dir, file), "utf8"))
    value.$id ??= `https://liquidify.dev/schemas/${key}.json`
    ajv.addSchema(value)
    schemas[key] = value.$id
  }
  const historicalSourceV3 = JSON.parse(
    await readFile(resolve(dir, "historical/template-v4/template.schema.json"), "utf8"),
  )
  ajv.addSchema(historicalSourceV3)
  const historicalV4 = JSON.parse(
    await readFile(resolve(dir, "historical/template-v4/template-bundle.schema.json"), "utf8"),
  )
  historicalV4.$id = "https://liquidify.dev/schemas/component-template-bundle-v4.json"
  ajv.addSchema(historicalV4)
  schemas.bundleV4 = historicalV4.$id
  for (const [key, file] of Object.entries({
    sourceV2: "template.schema.json",
    bundleV2: "template-bundle.schema.json",
  })) {
    const value = JSON.parse(await readFile(resolve(dir, "historical/template-v2", file), "utf8"))
    if (key === "bundleV2") value.$id = "https://liquidify.dev/schemas/component-template-bundle-v2.json"
    ajv.addSchema(value)
    schemas[key] = value.$id
  }
  const historicalV3 = JSON.parse(
    await readFile(resolve(dir, "historical/template-v3/template-bundle.schema.json"), "utf8"),
  )
  historicalV3.$id = "https://liquidify.dev/schemas/component-template-bundle-v3.json"
  ajv.addSchema(historicalV3)
  schemas.bundleV3 = historicalV3.$id
  const generated = standalone(ajv, schemas)
  const result = await build({
    absWorkingDir: root,
    stdin: { contents: generated, resolveDir: root, sourcefile: "documentation-validators.cjs", loader: "js" },
    bundle: true,
    write: false,
    format: "cjs",
    platform: "node",
    minify: true,
    legalComments: "eof",
    logLevel: "silent",
  })
  const outputs = new Map([
    ["artwork-reference.mjs", await readFile(resolve(root, "scripts/documentation/artwork-reference.mjs"))],
    ["sources.mjs", await readFile(resolve(root, "scripts/documentation/template/sources.mjs"))],
    ["validators.cjs", result.outputFiles[0].contents],
    [
      "check-exports.mjs",
      Buffer.from(
        (await readFile(resolve(root, "scripts/documentation/check-exports.mjs"), "utf8")).replace(
          /(["'])\.\/template\/sources\.mjs\1/,
          "$1./sources.mjs$1",
        ),
      ),
    ],
    ["check-exports.d.ts", await readFile(resolve(root, "scripts/documentation/check-exports.d.ts"))],
    ["contract.mjs", await readFile(resolve(root, "scripts/documentation/contract.mjs"))],
    ["linked-components.mjs", await readFile(resolve(root, "scripts/documentation/linked-components.mjs"))],
  ])
  const parser = await build({
    absWorkingDir: root,
    entryPoints: ["scripts/documentation/api-types.mjs"],
    bundle: true,
    write: false,
    format: "cjs",
    platform: "node",
    minify: true,
    legalComments: "eof",
    logLevel: "silent",
  })
  outputs.set("api-types.cjs", parser.outputFiles[0].contents)
  outputs.set(
    "api-types.mjs",
    Buffer.from(
      'import api from "./api-types.cjs"; export const {parseType, alternatives, callableReferences, displayTypes, propDisplayTypes} = api;\n',
    ),
  )
  outputs.set("check-api.mjs", await readFile(resolve(root, "scripts/documentation/check-api.mjs")))
  outputs.set("check-action-callbacks.mjs", await readFile(resolve(root, "scripts/check-action-callbacks.mjs")))
  for (const file of ["index.schema.json", "template-index.schema.json", "page.schema.json", "bundle.schema.json"])
    outputs.set(file, await readFile(resolve(dir, file)))
  const artifacts = {}
  for (const [name, data] of outputs) {
    const path = resolve(root, "packages/@liquidify/react/dist/documentation", name)
    const bytes = Buffer.from(data)
    if (checking) {
      if (!bytes.equals(await readFile(path))) throw new Error(`Stale documentation validator: ${name}`)
    } else {
      await mkdir(dirname(path), { recursive: true })
      await writeFile(path, bytes)
    }
    artifacts[`dist/documentation/${name}`] = createHash("sha256").update(bytes).digest("hex")
  }
  return artifacts
}
