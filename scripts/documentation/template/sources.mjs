/** Shared authoring/package-only source resolution. No network or filesystem writes. */
import { createHash } from "node:crypto"

const hash = (value) => createHash("sha256").update(JSON.stringify(value)).digest("hex")
export function canonicalAppleUrl(value) {
  const url = new URL(value)
  if (
    url.protocol !== "https:" ||
    url.hostname !== "developer.apple.com" ||
    url.port ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  )
    throw new Error("Expected a canonical HTTPS developer.apple.com source URL")
  const path = url.pathname.replace(/\.md$/, "").replace(/\/$/, "").toLowerCase()
  if (!/^\/(design\/human-interface-guidelines|documentation\/swiftui)\/[a-z0-9_()/:.-]+$/.test(path))
    throw new Error("Unsupported Apple source path")
  return `https://developer.apple.com${path}`
}
export function validateCatalog(catalog) {
  const ids = new Set(),
    urls = new Set()
  for (const source of catalog.sources) {
    if (ids.has(source.id) || urls.has(source.url)) throw new Error("Duplicate Apple source ID or URL")
    ids.add(source.id)
    urls.add(source.url)
    if (canonicalAppleUrl(source.url) !== source.url || source.markdownUrl !== `${source.url}.md`)
      throw new Error(`Noncanonical Apple source: ${source.id}`)
    if (source.kind !== (source.url.includes("/design/human-interface-guidelines/") ? "apple-hig" : "apple-swiftui"))
      throw new Error(`Source category mismatch: ${source.id}`)
    if (
      source.review &&
      source.review.sha256 === source.sha256 &&
      source.review.headings.some((h) => !source.headings.includes(h))
    )
      throw new Error(`Malformed source review headings: ${source.id}`)
  }
  return catalog
}
/** Related guidance follows the approved Button convention; never recase identifiers. */
export function validateRelatedGuidance(links) {
  const openingProse = (nodes) => {
    for (const node of nodes) {
      if (node.kind === "text") {
        const text = node.text.trimStart()
        if (text) return text
      } else if (["strong", "emphasis", "link"].includes(node.kind)) {
        const text = openingProse(node.content)
        if (text !== undefined) return text
      } else return ""
    }
  }
  for (const link of links) {
    const external = Boolean(link.sourceId) || /^https?:\/\//.test(link.href ?? "")
    const label = link.sourceId ?? link.title
    if (external && link.description !== undefined)
      throw new Error(
        `Related guidance ${label}: external references are links only; remove description and keep source rationale in evidence`,
      )
    if (!external && link.description !== undefined && !/^\p{Ll}/u.test(openingProse(link.description) ?? ""))
      throw new Error(
        `Related guidance ${label}: start the description with a lowercase connecting word, such as for; the renderer supplies the separating space`,
      )
  }
}
export function resolveResearch(page, catalog) {
  validateCatalog(catalog)
  validateRelatedGuidance(page.related)
  const known = new Map(catalog.sources.map((s) => [s.id, s])),
    selected = new Map(),
    diagnostics = [],
    related = [],
    selections = []
  const seen = new Set()
  for (const link of page.related) {
    if (!link.sourceId) {
      if (/^https?:\/\/developer\.apple\.com(?:\/|$)/i.test(link.href))
        throw new Error("Apple references must use a reviewed sourceId, not an authored URL")
      related.push(link)
      continue
    }
    if (seen.has(link.sourceId)) throw new Error(`Duplicate source reference: ${link.sourceId}`)
    seen.add(link.sourceId)
    const source = known.get(link.sourceId)
    if (!source) throw new Error(`Unknown Apple source: ${link.sourceId}`)
    if (link.headings.some((h) => !source.headings.includes(h)))
      throw new Error(`Unknown selected source heading: ${link.sourceId}`)
    selected.set(source.id, source)
    const { description, ...selection } = link
    selections.push(selection)
    related.push({
      title: `Apple: ${source.kind === "apple-swiftui" ? "SwiftUI " : ""}${source.title}`,
      href: source.url,
      ...(description ? { description } : {}),
    })
    if (source.status !== "retrieved")
      diagnostics.push(`Research ${source.id}: official source is unavailable; retrieve and read the relevant sections`)
    else if (
      !source.review ||
      source.review.sha256 !== source.sha256 ||
      link.headings.some((h) => !source.review.headings.includes(h))
    )
      diagnostics.push(`Research ${source.id}: selected source sections need review against the current content hash`)
  }
  if (![...selected.values()].some((s) => s.kind === "apple-hig") && !page.researchException)
    diagnostics.push(
      "Research: select relevant Apple HIG guidance or document a researchException for editorial review",
    )
  const research = {
    sources: [...selected.values()].sort((a, b) => a.id.localeCompare(b.id)),
    ...(page.researchException ? { exception: page.researchException } : {}),
  }
  return { related, research, diagnostics: diagnostics.sort(), fingerprint: hash({ research, selections }) }
}
