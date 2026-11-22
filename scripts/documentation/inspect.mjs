import { readFile } from "node:fs/promises"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
export function resolveComponent(components, name) {
  const normalize = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "")
  const found = components.filter((c) => [c.slug, c.name].some((value) => normalize(value) === normalize(name)))
  if (found.length === 1) return found[0]
  const matches = components
    .filter((c) => normalize(c.name).includes(normalize(name)) || normalize(name).includes(normalize(c.name)))
    .slice(0, 3)
    .map((c) => c.slug)
  const suggestions =
    normalize(name) === "modal"
      ? ["dialog", "sheet", "alert"]
      : matches.length
        ? matches
        : ["button", "text-field", "dialog"].filter((slug) => components.some((c) => c.slug === slug))
  throw new Error(
    `Unknown or ambiguous public component: ${name}. ${suggestions.length ? `Verified alternatives: ${suggestions.filter((s) => components.some((c) => c.slug === s)).join(", ")}` : "Use an exported component name or library slug."}`,
  )
}
export async function inspectComponent(
  name,
  root = resolve(dirname(fileURLToPath(import.meta.url)), "../.."),
  site = resolve(root, "../liquidify-page"),
) {
  const metadata = JSON.parse(await readFile(resolve(root, "packages/@liquidify/react/dist/metadata.json"), "utf8"))
  const component = resolveComponent(metadata.components, name)
  let page,
    legacyPage,
    officialSource = null,
    registration = []
  try {
    page = JSON.parse(
      await readFile(resolve(root, `docs/components/${component.slug}/documentation/template.json`), "utf8"),
    )
  } catch (e) {
    if (e.code !== "ENOENT") throw e
  }
  try {
    registration = JSON.parse(
      await readFile(resolve(site, "content/component-documentation-routes.json"), "utf8"),
    ).templateSlugs
  } catch (e) {
    if (e.code !== "ENOENT") throw e
  }
  try {
    legacyPage = JSON.parse(
      await readFile(resolve(root, `docs/components/${component.slug}/documentation/page.json`), "utf8"),
    )
  } catch (e) {
    if (e.code !== "ENOENT") throw e
  }
  const siteSource = `content/docs/building-blocks/components/${component.slug}.mdx`
  try {
    const text = await readFile(resolve(site, siteSource), "utf8")
    if (!text.includes("Documentation in preparation.") && !text.includes("<TranslationPending"))
      officialSource = siteSource
  } catch (e) {
    if (e.code !== "ENOENT") throw e
  }
  const reviewed = page?.review || page?.status === "ready" || legacyPage?.review || legacyPage?.status === "ready"
  return {
    slug: component.slug,
    name: component.name,
    mode:
      registration.includes(component.slug) || reviewed
        ? "audit"
        : page
          ? "resume"
          : officialSource
            ? "audit"
            : "create",
    officialSource,
    importPath: component.importPath,
    source: component.sourcePath,
    spec: component.specPath,
    properties: component.props.map((p) => p.name),
    template: page ? `docs/components/${component.slug}/documentation/template.json` : null,
    preview: registration.includes(component.slug)
      ? `/en/docs/building-blocks/components/${component.slug}`
      : `/en/design-preview/component-template/${component.slug}`,
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    if (!process.argv[2]) throw Error("Usage: docs:inspect <exported-name-or-slug>")
    console.log(JSON.stringify(await inspectComponent(process.argv[2]), null, 2))
  } catch (e) {
    console.error(e.message)
    process.exitCode = 1
  }
}
