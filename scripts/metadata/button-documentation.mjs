import { createHash } from "node:crypto"
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises"
import { dirname, relative, resolve } from "node:path"

export const digest = (value) => createHash("sha256").update(value).digest("hex")
const json = (value) => `${JSON.stringify(value, null, 2)}\n`
export function flattenTokens(value, prefix = []) {
  if (["string", "number", "boolean"].includes(typeof value)) return { [`--lq-${prefix.join("-")}`]: value }
  if (!value || typeof value !== "object" || Array.isArray(value)) return {}
  return Object.assign({}, ...Object.entries(value).map(([key, child]) => flattenTokens(child, [...prefix, key])))
}
export function resolveTokens(names, metadata) {
  const values = flattenTokens(metadata.tokens)
  return names.map((name) =>
    Object.hasOwn(values, name)
      ? {
          name,
          available: true,
          value: values[name],
          packageName: metadata.package.name,
          version: metadata.package.version,
        }
      : { name, available: false, reason: "No matching value in the token package artifact" },
  )
}
export function verifyDependency(metadata, expected, manifest) {
  const { fingerprint, ...payload } = metadata
  if (digest(JSON.stringify(payload)) !== fingerprint) throw new Error("Dependency metadata fingerprint mismatch")
  if (
    manifest.version !== metadata.package.version ||
    expected.version !== manifest.version ||
    expected.fingerprint !== fingerprint
  )
    throw new Error(`Stale dependency: ${metadata.package.name}`)
}
/** Read immutable legacy v1 snapshots as well as versioned bundles. */
export function readDocumentationBundle(value) {
  const {fingerprint,...payload}=value
  if (value.format === "liquidify-component-template" && [1,2,3,4].includes(value.schemaVersion) && digest(JSON.stringify(payload))===fingerprint && value.page) return value
  if (![1,2].includes(value.schemaVersion) || digest(JSON.stringify(payload))!==fingerprint) throw new Error("Invalid documentation snapshot")
  if(value.schemaVersion===1 && !value.authored?.locales) throw new Error("Incomplete v1 documentation snapshot")
  if(value.schemaVersion===2 && !value.page) throw new Error("Incomplete v2 documentation bundle")
  return value
}
export async function buildButtonDocumentation(root,payload,checking) {
  const {buildComponentDocumentation}=await import("../documentation/build.mjs")
  return buildComponentDocumentation(root,payload,checking)
}
