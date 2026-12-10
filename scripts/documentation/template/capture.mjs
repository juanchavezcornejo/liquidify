import { execFile } from "node:child_process"
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { createServer } from "node:http"
import { homedir, tmpdir } from "node:os"
import { basename, dirname, extname, join, resolve } from "node:path"
import { pathToFileURL } from "node:url"
import { promisify } from "node:util"
import { chromium } from "@playwright/test"
import { hash, json } from "../build.mjs"
import { compileTemplateExamples } from "./examples.mjs"
import { imageDimensions, inside, mobileSceneSource } from "./model.mjs"

const executeFile = promisify(execFile)

async function renderScene(source) {
  const renderer =
    // biome-ignore lint/suspicious/noUndeclaredEnvVars: optional renderer for standalone documentation captures.
    process.env.LIQUIDIFY_DOCS_IMAGE_RENDERER ?? join(homedir(), ".codex/skills/liquidify-docs-image/scripts/render")
  const out = await mkdtemp(join(tmpdir(), "liquidify-docs-image-"))
  const slug = basename(source, ".scene.json")
  try {
    await executeFile(process.execPath, [renderer, source, "--out", out])
    const result = {}
    for (const theme of ["light", "dark"]) {
      result[theme] = {}
      for (const format of ["svg", "png"])
        result[theme][format] = await readFile(join(out, `${slug}-${theme}.${format}`))
    }
    return result
  } finally {
    await rm(out, { recursive: true, force: true })
  }
}

// Isolated popups need room to open at their natural size before the image is cropped.
function stageSize(value) {
  const match = /^(\d+)x(\d+)$/.exec(value)
  if (!match) throw new Error(`Invalid capture stage: ${value}`)
  return { width: Number(match[1]), height: Number(match[2]) }
}

function centeredCrop(bounds, frame, stage) {
  if (bounds.width > frame.width || bounds.height > frame.height)
    throw new Error("Isolated subject exceeds the registered figure dimensions")
  const x = Math.round(bounds.x + (bounds.width - frame.width) / 2)
  const y = Math.round(bounds.y + (bounds.height - frame.height) / 2)
  if (x < 0 || y < 0 || x + frame.width > stage.width || y + frame.height > stage.height)
    throw new Error("Isolated capture falls outside the fixture viewport")
  return { x, y, width: frame.width, height: frame.height }
}

export async function captureTemplateFigures(ctx, component, page, figures = page.figures) {
  const { dir, evidence, examples } = await compileTemplateExamples(ctx, component, page)
  const base = resolve(ctx.root, ".cache/documentation-templates", page.slug)
  const server = createServer(async (req, res) => {
    try {
      const path = await inside(base, decodeURIComponent(new URL(req.url, "http://localhost").pathname).slice(1))
      res.setHeader(
        "Content-Type",
        { ".html": "text/html", ".css": "text/css", ".js": "text/javascript" }[extname(path)] ??
          "application/octet-stream",
      )
      res.end(await readFile(path))
    } catch {
      res.writeHead(404).end()
    }
  })
  await new Promise((done) => server.listen(0, "127.0.0.1", done))
  const browser = await chromium.launch()
  try {
    for (const figure of figures.filter((f) => f.kind === "capture" || f.kind === "diagram")) {
      const scene = figure.kind === "diagram" && figure.source.endsWith(".scene.json")
      const sceneAssets = scene && (await renderScene(await inside(dir, figure.source)))
      const mobileSource = await mobileSceneSource(dir, figure)
      const mobileAssets = mobileSource && (await renderScene(await inside(dir, mobileSource)))
      if (!figure.assets) {
        figure.assets = Object.fromEntries(
          ["light", "dark"].map((theme) => {
            const source = `template-assets/${figure.id}-${theme}.${figure.kind === "diagram" ? "svg" : "png"}`
            const dimensions = sceneAssets
              ? imageDimensions(sceneAssets[theme].svg, source)
              : { width: 960, height: 540 }
            return [theme, { source, ...dimensions }]
          }),
        )
      }
      const receipt = {
        format: "liquidify-template-figure",
        schemaVersion: 1,
        package: ctx.payload.package.version,
        evidence: evidence.fingerprint,
        source:
          figure.kind === "capture"
            ? examples[figure.example].sha256
            : hash(await readFile(await inside(dir, figure.source))),
        browser: figure.kind === "capture" ? browser.version() : scene ? "liquidify-docs-image" : "code-driven-svg",
        assets: {},
      }
      for (const size of ["assets", "mobile"])
        for (const theme of ["light", "dark"]) {
          const asset = figure[size]?.[theme]
          if (!asset) continue
          const path = resolve(dir, asset.source)
          if (!path.startsWith(`${dir}/`) || asset.source.split("/").includes(".."))
            throw new Error("Unsafe capture destination")
          await mkdir(dirname(path), { recursive: true })
          if (figure.kind === "diagram") {
            let bytes
            if (sceneAssets) {
              const formats = (size === "mobile" && mobileAssets ? mobileAssets : sceneAssets)[theme]
              bytes = formats[extname(path).slice(1)]
              if (!bytes) throw new Error(`Unsupported scene export: ${asset.source}`)
              if (mobileSource) {
                const pairedFormat = path.endsWith(".svg") ? "png" : "svg"
                await writeFile(path.slice(0, -3) + pairedFormat, formats[pairedFormat])
              }
            } else {
              if (!figure.source.endsWith(".mjs"))
                throw new Error("Diagram production source must be a .scene.json file or an .mjs module")
              const { renderFigure } = await import(pathToFileURL(await inside(dir, figure.source)).href)
              if (typeof renderFigure !== "function")
                throw new Error("Diagram source must export renderFigure({theme,width,height}) returning SVG")
              bytes = Buffer.from(await renderFigure({ theme, width: asset.width, height: asset.height }))
            }
            const dimensions = imageDimensions(bytes, path)
            if (dimensions.width !== asset.width || dimensions.height !== asset.height)
              throw new Error("Diagram output dimensions differ from its definition")
            await writeFile(path, bytes)
          } else {
            const view = await browser.newPage({
              viewport: { width: asset.width, height: asset.height },
              colorScheme: theme,
              deviceScaleFactor: 1,
              reducedMotion: "reduce",
            })
            await view.goto(`http://127.0.0.1:${server.address().port}/${figure.example}/index.html?theme=${theme}`)
            await view.locator("#root > *").first().waitFor()
            const frame = view.locator("[data-capture-isolate]")
            const isolate = (await frame.count()) && (await frame.getAttribute("data-capture-isolate"))
            const stageAttr = size === "mobile" ? "data-capture-mobile-stage" : "data-capture-stage"
            const stageValue = isolate && (await frame.getAttribute(stageAttr))
            const stage = stageValue && stageSize(stageValue)
            if (stage) {
              await view.setViewportSize(stage)
              await view.reload()
              await view.locator(isolate).waitFor()
            }
            await view.evaluate(() => document.fonts.ready)
            if (await view.locator("[data-capture-focus]").count())
              for (let n = 0; n < 40; n++) {
                await view.keyboard.press("Tab")
                if (await view.locator("[data-capture-focus]").evaluate((el) => el === document.activeElement)) break
              }
            const keys = view.locator("[data-capture-keys]")
            if (await keys.count()) {
              for (const key of (await keys.getAttribute("data-capture-keys")).split(/\s+/))
                await view.keyboard.press(key)
              if (!(await view.evaluate(() => document.activeElement?.matches(":focus-visible"))))
                throw new Error("Capture keyboard sequence did not leave a visible focus indicator")
            }
            let clip
            if (isolate) {
              const subject = view.locator(isolate)
              // A popup can paint its focus indicator alongside its scrollable panel.
              // Include that real DOM layer when isolating the example from its trigger.
              const include = await frame.getAttribute("data-capture-include")
              const parts = include ? [subject, view.locator(include)] : [subject]
              for (const part of parts) {
                await part.waitFor()
                await part.evaluate((element) => element.setAttribute("data-capture-subject", ""))
              }
              if (stage) clip = centeredCrop(await subject.boundingBox(), asset, stage)
            }
            await view.screenshot({
              path,
              animations: "disabled",
              clip,
              ...(isolate && {
                omitBackground: true,
                style: `html, body { background: transparent !important; }
                  body * { visibility: hidden !important; }
                  [data-capture-subject], [data-capture-subject] * { visibility: visible !important; }`,
              }),
            })
            await view.close()
          }
          receipt.assets[`${size}/${theme}`] = {
            path: asset.source,
            width: asset.width,
            height: asset.height,
            sha256: hash(await readFile(path)),
          }
        }
      figure.provenance = `template-assets/${figure.id}.receipt.json`
      await mkdir(resolve(dir, "template-assets"), { recursive: true })
      await writeFile(resolve(dir, figure.provenance), json(receipt))
    }
    return page
  } finally {
    await browser.close()
    await new Promise((done) => server.close(done))
  }
}
