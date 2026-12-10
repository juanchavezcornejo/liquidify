import { createHash } from "node:crypto"
import { readFileSync, writeFileSync } from "node:fs"
import { brotliCompressSync, constants, gzipSync } from "node:zlib"

export const json = (file) => JSON.parse(readFileSync(file, "utf8"))
export const save = (file, data) => writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`)
export const manifest = (name) => json(`node_modules/@liquidify/${name}/package.json`)
const measured = new Map()
export function metrics(value) {
  const bytes = Buffer.from(value)
  const sha256 = createHash("sha256").update(bytes).digest("hex")
  if (!measured.has(sha256)) {
    measured.set(sha256, {
      sha256,
      bytes: bytes.length,
      gzip: gzipSync(bytes, { level: 9 }).length,
      brotli: brotliCompressSync(bytes, { params: { [constants.BROTLI_PARAM_QUALITY]: 6 } }).length,
    })
  }
  return measured.get(sha256)
}

export function totals(assets) {
  return Object.fromEntries(
    ["bytes", "gzip", "brotli"].map((metric) => [metric, assets.reduce((sum, file) => sum + file[metric], 0)]),
  )
}
