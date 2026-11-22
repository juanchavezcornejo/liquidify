/** Explicit source retrieval/read/review. Normal documentation validation stays offline. */

import { createHash } from "node:crypto"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { templateSchemas } from "./template/model.mjs"
import { canonicalAppleUrl, validateCatalog } from "./template/sources.mjs"

const root = resolve(process.env.LIQUIDIFY_DOCS_ROOT ?? resolve(dirname(fileURLToPath(import.meta.url)), "../..")),
  catalogPath = resolve(root, "docs/component-documentation/sources.json")
const digest = (value) => createHash("sha256").update(value).digest("hex")
const args = process.argv.slice(2),
  [command, id] = args
const arg = (flag) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined)
const headings = args.flatMap((a, i) => (a === "--heading" ? [args[i + 1]] : []))
const put = (path, value) => writeFile(path, `${JSON.stringify(value, null, 2)}\n`)
try {
  const catalog = JSON.parse(await readFile(catalogPath, "utf8")),
    validate = (await templateSchemas(root)).catalog
  const record = catalog.sources.find((s) => s.id === id)
  const cache = resolve(process.env.LIQUIDIFY_DOC_SOURCE_CACHE ?? resolve(root, ".cache/documentation-sources"))
  const cacheFile = (url) => resolve(cache, `${digest(url)}.md`)
  async function saved() {
    if (!validate(catalog)) throw Error(JSON.stringify(validate.errors))
    validateCatalog(catalog)
    catalog.sources.sort((a, b) => a.id.localeCompare(b.id))
    await put(catalogPath, catalog)
  }
  if (command === "list") {
    console.log(JSON.stringify(catalog, null, 2))
  } else if (command === "fetch") {
    if (!/^[a-z][a-z0-9-]*$/.test(id ?? "")) throw Error("Supply a stable source ID")
    const url = canonicalAppleUrl(arg("--url") ?? record?.url ?? ""),
      kind = arg("--kind") ?? record?.kind
    if (!["apple-hig", "apple-swiftui"].includes(kind)) throw Error("Supply --kind apple-hig or apple-swiftui")
    if (record && (url !== record.url || kind !== record.kind))
      throw Error("Existing source identity is immutable; use a new ID")
    if (record?.status === "retrieved" && !args.includes("--refresh")) {
      const raw = await readFile(cacheFile(url)).catch(() => null)
      if (raw && digest(raw) === record.sha256) {
        console.log(JSON.stringify(record, null, 2))
        process.exit(0)
      }
    }
    const result = {
      id,
      kind,
      title: record?.title ?? id,
      url,
      markdownUrl: `${url}.md`,
      status: "unavailable",
      retrievedAt: new Date().toISOString(),
      headings: record?.headings ?? [],
      ...(record?.sha256 ? { sha256: record.sha256 } : {}),
      ...(record?.review ? { review: record.review } : {}),
    }
    try {
      const response = await fetch(result.markdownUrl, {
        signal: AbortSignal.timeout(25000),
        headers: { Accept: "text/markdown,text/plain" },
      })
      if (!response.ok) throw Error(`HTTP ${response.status}`)
      const text = await response.text(),
        title = text.match(/^# (.+)$/m)?.[1]
      if (!title || /<html/i.test(text.slice(0, 500))) throw Error("Response is not Apple documentation Markdown")
      Object.assign(result, {
        title,
        status: "retrieved",
        sha256: digest(text),
        headings: [...new Set([...text.matchAll(/^#{1,6} (.+)$/gm)].map((m) => m[1]))],
      })
      await mkdir(cache, { recursive: true })
      await writeFile(cacheFile(url), text)
    } catch (error) {
      result.error = error.message
    }
    catalog.sources = catalog.sources.filter((s) => s.id !== id)
    catalog.sources.push(result)
    await saved()
    console.log(JSON.stringify(result, null, 2))
    if (result.status !== "retrieved") process.exitCode = 1
  } else if (command === "read" || command === "review") {
    if (record?.status !== "retrieved") throw Error("Retrieve the source first")
    const text = await readFile(cacheFile(record.url), "utf8")
    if (digest(text) !== record.sha256) throw Error("Source cache hash mismatch; fetch --refresh")
    if (!headings.length || headings.some((h) => !record.headings.includes(h)))
      throw Error("Supply existing sections with repeated --heading flags")
    if (command === "read") {
      console.log(`Source: ${record.url}\nSHA-256: ${record.sha256}\n`)
      let include = false,
        level = 0
      for (const line of text.split("\n")) {
        const heading = line.match(/^(#{1,6}) (.+)$/)
        if (heading) {
          if (headings.includes(heading[2])) {
            include = true
            level = heading[1].length
          } else if (heading[1].length <= level) include = false
        }
        if (include) console.log(line)
      }
    } else {
      const reviewer = arg("--reviewer")
      if (!reviewer?.trim())
        throw Error("Read the sections first, then supply --reviewer NAME; this records a review, not performs one")
      record.review = {
        reviewer,
        reviewedAt: new Date().toISOString(),
        sha256: record.sha256,
        headings: [
          ...new Set(record.review?.sha256 === record.sha256 ? [...record.review.headings, ...headings] : headings),
        ],
      }
      await saved()
      console.log(JSON.stringify(record.review, null, 2))
    }
  } else
    throw Error(
      "Usage: docs:sources list | fetch ID --url URL --kind apple-hig|apple-swiftui [--refresh] | read ID --heading SECTION | review ID --heading SECTION --reviewer NAME",
    )
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
