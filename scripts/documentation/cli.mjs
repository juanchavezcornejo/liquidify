import { access, mkdir, writeFile } from "node:fs/promises"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  assertSchema,
  buildComponentDocumentation,
  contentFingerprint,
  context,
  figureFingerprint,
  json,
  pageDirectory,
  readJson,
  resolvePage,
  validateReferences,
} from "./build.mjs"
import { captureFigures } from "./capture.mjs"
import { compileExamples } from "./examples.mjs"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..")
const [command, requested, ...args] = process.argv.slice(2)
const payload = await readJson(resolve(root, "packages/@liquidify/react/dist/metadata.json"))
const all = !requested || requested === "--all",
  components = payload.components.filter((c) => all || c.slug === requested)
const manifest = await readJson(resolve(root, "packages/@liquidify/react/package.json"))
const isTemplate = (component) =>
  manifest.exports[`./documentation/${component.slug}.json`] === `./dist/documentation/templates/${component.slug}.json`
if (!components.length) throw new Error(`Unknown component: ${requested}`)
if (command === "scaffold") {
  for (const component of components) {
    if (isTemplate(component)) continue
    const dir = pageDirectory(root, component.slug),
      path = resolve(dir, "page.json")
    try {
      await access(path)
      continue
    } catch {}
    await mkdir(resolve(dir, "examples"), { recursive: true })
    await mkdir(resolve(dir, "assets"), { recursive: true })
    await writeFile(
      path,
      json({
        $schema: "../../../component-documentation/page.schema.json",
        schemaVersion: 2,
        slug: component.slug,
        title: component.name,
        summary: `${component.name} documentation is being prepared.`,
        status: "draft",
        sections: [],
        examples: [],
        figures: [],
        props: [],
        tokens: [],
        related: [],
        figureBriefs: component.anatomy.length
          ? [
              `Capture ${component.name}'s meaningful parts from a documented example, with labels that explain their purpose. Review whether a figure adds value beyond the live example.`,
            ]
          : [],
      }),
    )
  }
  if (all)
    await writeFile(
      resolve(root, "docs/component-documentation/inventory.json"),
      json({ schemaVersion: 1, version: "v1", components: payload.components.map((c) => c.slug).sort() }),
    )
} else {
  const { validate, tokens } = await context(root, payload)
  const report = []
  for (const component of components) {
    if (isTemplate(component)) {
      if (["examples", "capture", "review"].includes(command)) {
        const { runTemplateCli } = await import("./template/cli.mjs")
        await runTemplateCli([command, component.slug, ...args], root)
      }
      const { resolveTemplate, templateContext } = await import("./template/build.mjs")
      const { bundle } = await resolveTemplate(await templateContext(root, payload), component)
      report.push({ slug: component.slug, status: bundle.page.status, diagnostics: bundle.diagnostics })
      continue
    }
    const path = resolve(pageDirectory(root, component.slug), "page.json"),
      page = await readJson(path)
    assertSchema(validate.page, page, component.slug)
    validateReferences(page, component)
    if (command === "examples" || command === "capture") await compileExamples(root, payload, component, page)
    if (command === "capture") {
      await mkdir(resolve(pageDirectory(root, page.slug), "assets"), { recursive: true })
      await captureFigures(root, payload, component, page)
      await writeFile(path, json(page))
    }
    if (command === "review") {
      const reviewer = args[args.indexOf("--reviewer") + 1]
      if (!args.includes("--reviewer") || !reviewer)
        throw new Error(
          "Review prose and figures first, then provide --reviewer NAME. This command records a review; it does not perform one.",
        )
      if (page.status === "ready") page.status = "draft"
      await writeFile(path, json(page))
      const { bundle } = await resolvePage(root, payload, component, validate, tokens)
      const failures = bundle.diagnostics.filter((d) => !d.startsWith("Editorial review"))
      if (failures.length) throw new Error(failures.join("\n"))
      page.review = {
        reviewer,
        reviewedAt: new Date().toISOString(),
        evidence: bundle.evidence.fingerprint,
        content: contentFingerprint(page),
        figures: figureFingerprint(bundle.figures),
      }
      page.status = "ready"
      await writeFile(path, json(page))
    }
    const { bundle } = await resolvePage(root, payload, component, validate, tokens)
    report.push({ slug: component.slug, status: page.status, diagnostics: bundle.diagnostics })
  }
  if (command === "build") await buildComponentDocumentation(root, payload)
  else if (!["validate", "examples", "capture", "review", "report", "release"].includes(command))
    throw new Error(`Unknown command ${command}`)
  if (command === "report")
    await writeFile(
      resolve(root, "docs/component-documentation/readiness.json"),
      json({
        inventory: payload.components.length,
        ready: report.filter((p) => p.status === "ready").length,
        draft: report.filter((p) => p.status === "draft").length,
        components: report,
      }),
    )
  console.log(
    json({
      inventory: payload.components.length,
      ready: report.filter((p) => p.status === "ready").length,
      draft: report.filter((p) => p.status === "draft").length,
      components: report,
    }),
  )
  if (
    command === "release" &&
    (report.length !== payload.components.length || report.some((p) => p.status !== "ready" || p.diagnostics.length))
  ) {
    process.exitCode = 1
    console.error("Release blocked: every declared v1 component must be ready.")
  }
}
