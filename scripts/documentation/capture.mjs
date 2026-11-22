import { readFile, writeFile } from "node:fs/promises"
import { createServer } from "node:http"
import { extname, resolve } from "node:path"
import { chromium } from "@playwright/test"
import { evidenceFor, hash, json, pageDirectory } from "./build.mjs"
// Capture the very same compiled example that the consumer displays.
export async function captureFigures(root, payload, component, page) {
  const evidence = await evidenceFor(root, payload, component, page),
    base = resolve(root, ".cache/documentation", page.slug)
  const server = createServer(async (req, res) => {
    try {
      const path = resolve(base, decodeURIComponent(new URL(req.url, "http://localhost").pathname).slice(1))
      if (!path.startsWith(`${base}/`)) {
        res.writeHead(403).end()
        return
      }
      res.setHeader(
        "Content-Type",
        { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" }[extname(path)] ??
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
    for (const figure of page.figures) {
      const receipt = {
        schemaVersion: 1,
        example: figure.example,
        package: payload.package.version,
        evidence: evidence.fingerprint,
        source: hash(
          await readFile(
            resolve(pageDirectory(root, page.slug), page.examples.find((e) => e.id === figure.example).source),
          ),
        ),
        viewport: { width: figure.width, height: figure.height },
        browser: browser.version(),
        themes: {},
      }
      for (const theme of ["light", "dark"]) {
        const view = await browser.newPage({
          viewport: receipt.viewport,
          colorScheme: theme,
          deviceScaleFactor: 1,
          reducedMotion: "reduce",
        })
        await view.goto(`http://127.0.0.1:${server.address().port}/${figure.example}/index.html?theme=${theme}`)
        await view.locator("[data-doc-example]").waitFor()
        await view.evaluate(() => document.fonts.ready)
        // Focus states are created through the keyboard, never a cosmetic class.
        const focus = await view.locator("[data-capture-focus]").count()
        if (focus)
          for (let n = 0; n < 30; n++) {
            await view.keyboard.press("Tab")
            if (await view.locator("[data-capture-focus]").evaluate((el) => el === document.activeElement)) break
          }
        await view.screenshot({
          path: resolve(pageDirectory(root, page.slug), `assets/${figure.id}-${theme}.png`),
          animations: "disabled",
        })
        const path = `assets/${figure.id}-${theme}.png`,
          bytes = await readFile(resolve(pageDirectory(root, page.slug), path))
        receipt.themes[theme] = { path, sha256: hash(bytes) }
        await view.close()
      }
      const path = `assets/${figure.id}.capture.json`
      await writeFile(resolve(pageDirectory(root, page.slug), path), json(receipt))
      figure.capture = path
    }
  } finally {
    await browser.close()
    await new Promise((done) => server.close(done))
  }
}
