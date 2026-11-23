import { mkdir, writeFile } from "node:fs/promises"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { json, pageDirectory, readJson } from "../build.mjs"
import { buildTemplates, exists, resolveTemplate, templateContext } from "./build.mjs"
import { captureTemplateFigures } from "./capture.mjs"
import { compileTemplateExamples } from "./examples.mjs"
import { contentHash } from "./model.mjs"

export function scaffoldTemplate(component) {
  const sections = [
    ["usage", "Usage", "usage"],
    ["accessibility", "Accessibility", "accessibility"],
    ["api-reference", "API reference", "api"],
    ["customization-and-tokens", "Customization and tokens", "customization"],
    ["related-guidance", "Related guidance", "related"],
  ].map(([id, title, role]) => ({
    id,
    title,
    role,
    blocks:
      role === "api"
        ? [{ kind: "reference", reference: "props" }]
        : role === "customization"
          ? [{ kind: "reference", reference: "tokens" }]
          : role === "related"
            ? [
                { kind: "reference", reference: "related" },
                { kind: "reference", reference: "resources" },
              ]
            : [],
  }))
  return {
    $schema: "../../../component-documentation/template.schema.json",
    schemaVersion: 3,
    slug: component.slug,
    status: "draft",
    header: {
      description: `${component.name} documentation is being prepared.`,
      introduction: [{ kind: "text", text: "Explain when developers should use this component." }],
    },
    sections,
    examples: [],
    figures: [],
    props: [],
    tokens: [],
    related: [],
    resources: [{ kind: "source" }, ...(component.storyIds.length ? [{ kind: "storybook" }] : [])],
    figureBriefs: [],
  }
}
export async function runTemplateCli(argv, root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..")) {
  const [command, ...args] = argv.filter((arg) => arg !== "--template")
  const requested = args[0],
    all = !requested || requested === "--all"
  const payload = await readJson(resolve(root, "packages/@liquidify/react/dist/metadata.json"))
  const components = payload.components.filter((c) => all || c.slug === requested)
  if (!components.length) throw new Error(`Unknown component: ${requested}`)
  const ctx = await templateContext(root, payload),
    report = []
  for (const component of components) {
    const dir = pageDirectory(root, component.slug),
      path = resolve(dir, "template.json")
    if (command === "scaffold") {
      if (!(await exists(path))) {
        await mkdir(dir, { recursive: true })
        await writeFile(path, json(scaffoldTemplate(component)))
      }
      continue
    }
    if (!(await exists(path))) {
      report.push({
        slug: component.slug,
        status: "not authored",
        diagnostics: [`Run docs:scaffold --template ${component.slug}`],
      })
      continue
    }
    let page = await readJson(path)
    if (command === "examples") await compileTemplateExamples(ctx, component, page)
    if (command === "capture") {
      page = await captureTemplateFigures(ctx, component, page)
      page.status = "draft"
      delete page.review
      await writeFile(path, json(page))
    }
    if (command === "review") {
      const reviewer = args[args.indexOf("--reviewer") + 1]
      if (!args.includes("--reviewer") || !reviewer)
        throw new Error(
          "Review prose, examples and figures first; then supply --reviewer NAME. This records a review; it does not perform one.",
        )
      const result = await resolveTemplate(ctx, component, { ...page, status: "draft" })
      const failures = result.bundle.diagnostics.filter((d) => !d.startsWith("Editorial review"))
      if (failures.length) throw new Error(failures.join("\n"))
      page.review = {
        reviewer,
        reviewedAt: new Date().toISOString(),
        evidence: result.bundle.evidence.fingerprint,
        content: contentHash(page),
        figures: result.figureHash,
      }
      page.status = "ready"
      await resolveTemplate(ctx, component, page)
      await writeFile(path, json(page))
    }
    const { bundle } = await resolveTemplate(ctx, component, page)
    report.push({ slug: component.slug, status: page.status, diagnostics: bundle.diagnostics })
  }
  if (command === "build") await buildTemplates(root, payload, args.includes("--check"))
  else if (!["scaffold", "validate", "examples", "capture", "review", "report", "release"].includes(command))
    throw new Error(`Unknown template command: ${command}`)
  const result = {
    inventory: payload.components.length,
    scope: components.length,
    ready: report.filter((r) => r.status === "ready").length,
    draft: report.filter((r) => r.status === "draft").length,
    notAuthored: report.filter((r) => r.status === "not authored").length,
    components: report,
  }
  if (command === "report" && !args.includes("--check"))
    await writeFile(resolve(root, "docs/component-documentation/template-readiness.json"), json(result))
  console.log(json(result))
  if (
    command === "release" &&
    (report.length !== payload.components.length || report.some((p) => p.status !== "ready" || p.diagnostics.length))
  )
    throw new Error(
      "Template release blocked: every declared component must be reviewed. No public routes have changed.",
    )
  return result
}
