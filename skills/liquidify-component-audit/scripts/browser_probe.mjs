// Capture actual browser states and unfiltered axe results. Interpretation is separate.
import { createRequire } from "node:module"
import { mkdir, writeFile, realpath } from "node:fs/promises"
import { resolve, relative, isAbsolute, dirname, basename, sep } from "node:path"
import { parseArgs } from "node:util"
const { values } = parseArgs({ options: {
  library: { type: "string" }, url: { type: "string" }, selector: { type: "string" },
  output: { type: "string" }, browser: { type: "string", default: "chromium" },
  trigger: { type: "string" }, "theme-global": { type: "string" },
  "app-contrast-global": { type: "string" }, "app-contrast-value": { type: "string", default: "true" },
  "app-contrast-url": { type: "string" }, "app-contrast-active-selector": { type: "string" },
} })
for (const key of ["library", "url", "selector", "output"]) if (!values[key]) throw new Error(`--${key} required`)
const library = await realpath(values.library)
// Resolve the existing parent before containment checks: an external alias may
// point into the library (including /var -> /private/var on macOS).
const requestedOutput = resolve(values.output)
const output = resolve(await realpath(dirname(requestedOutput)), basename(requestedOutput))
const rel = relative(library, output)
if (!rel || (rel !== ".." && !rel.startsWith(`..${sep}`) && !isAbsolute(rel))) throw new Error("Evidence output must be outside the library copy")
await mkdir(output, { recursive: false })
const require = createRequire(resolve(library, "package.json"))
const reactRequire = createRequire(resolve(library, "packages/@liquidify/react/package.json"))
const engines = require("@playwright/test")
const AxeBuilder = reactRequire("@axe-core/playwright").default
if (!["chromium", "webkit", "firefox"].includes(values.browser)) throw new Error("Unknown browser engine")
const browser = await engines[values.browser].launch()
const results = []
try {
  for (const mode of ["normal", "os-increased", "app-increased", "forced-colors"]) for (const theme of ["light", "dark"]) for (const width of [320, 1280]) {
    const id = `${mode}-${theme}-${width}`
    if (mode === "app-increased" && (!(values["app-contrast-global"] || values["app-contrast-url"]) || !values["app-contrast-active-selector"])) {
      results.push({ id, mode, theme, width, status: "unavailable", error: "Supply a real app contrast fixture/global and an activation selector; no mode is simulated by stamping DOM attributes" })
      continue
    }
    let context
    try {
      context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: theme,
        contrast: mode === "os-increased" ? "more" : "no-preference",
        forcedColors: mode === "forced-colors" ? "active" : "none" })
    } catch (error) {
      results.push({ id, mode, theme, width, status: "unavailable", error: String(error) })
      continue
    }
    const page = await context.newPage()
    const errors = []
    page.on("pageerror", e => errors.push(String(e)))
    const url = new URL(mode === "app-increased" && values["app-contrast-url"] || values.url)
    const globals = (url.searchParams.get("globals") ?? "").split(";").filter(Boolean)
    const setGlobal = (key, value) => {
      if (!key) return
      for (let i = globals.length - 1; i >= 0; i--) if (globals[i].startsWith(`${key}:`)) globals.splice(i, 1)
      globals.push(`${key}:${value}`)
    }
    setGlobal(values["theme-global"], theme)
    if (mode === "app-increased") setGlobal(values["app-contrast-global"], values["app-contrast-value"])
    if (globals.length) url.searchParams.set("globals", globals.join(";"))
    try {
      await page.goto(url.href)
      if (values.trigger) await page.getByRole("button", { name: values.trigger, exact: true }).click()
      await page.locator(values.selector).first().waitFor({ state: "visible" })
      await page.evaluate(() => document.fonts.ready)
      if (mode === "app-increased") await page.locator(values["app-contrast-active-selector"]).first().waitFor({ state: "attached" })
      const media = await page.evaluate(() => ({
        increasedContrast: matchMedia("(prefers-contrast: more)").matches,
        forcedColors: matchMedia("(forced-colors: active)").matches,
        dark: matchMedia("(prefers-color-scheme: dark)").matches,
      }))
      if (media.dark !== (theme === "dark") || media.increasedContrast !== (mode === "os-increased") || media.forcedColors !== (mode === "forced-colors")) throw new Error("Requested media mode was not activated: " + JSON.stringify(media))
      // Keep violations, incomplete, inapplicable and passes. Do not suppress contrast.
      const axe = await new AxeBuilder({ page }).include(values.selector).analyze()
      const computed = await page.locator(values.selector).evaluateAll(elements => elements.map(el => {
        const style = getComputedStyle(el)
        const rect = el.getBoundingClientRect()
        const ancestors = []
        for (let node = el.parentElement; node; node = node.parentElement) {
          const s = getComputedStyle(node)
          ancestors.push({ tag: node.tagName, color: s.color, background: s.backgroundColor, backgroundImage: s.backgroundImage, opacity: s.opacity, contrast: node.getAttribute("data-glass-contrast") })
        }
        return { tag: el.tagName, text: el.textContent?.slice(0, 160), colorScheme: style.colorScheme,
          color: style.color, background: style.backgroundColor, backgroundImage: style.backgroundImage,
          border: style.borderColor, outline: style.outline, boxShadow: style.boxShadow,
          opacity: style.opacity, fontSize: style.fontSize, fontWeight: style.fontWeight,
          forcedColorAdjust: style.forcedColorAdjust, ancestors, width: rect.width, height: rect.height,
          x: rect.x, y: rect.y, scrollWidth: el.scrollWidth, clientWidth: el.clientWidth }
      }))
      const focusSteps = []
      for (let step = 0; step < 6; step++) {
        await page.keyboard.press("Tab")
        focusSteps.push(await page.evaluate(() => {
          const el = document.activeElement, style = getComputedStyle(el)
          return { tag: el.tagName, id: el.id, text: el.textContent?.slice(0, 100),
            outline: style.outline, boxShadow: style.boxShadow, color: style.color, background: style.backgroundColor }
        }))
      }
      const result = { id, mode, media, focusSteps, appActivationSelector: mode === "app-increased" ? values["app-contrast-active-selector"] : null, url: url.href, engine: values.browser, browserVersion: browser.version(),
        viewport: { width, height: 900 }, requestedTheme: theme, capturedAt: new Date().toISOString(),
        selector: values.selector, pageErrors: errors, computed, axe }
      await writeFile(resolve(output, `${id}.json`), JSON.stringify(result, null, 2))
      await page.screenshot({ path: resolve(output, `${id}.png`), fullPage: true })
      results.push({ id, mode, theme, width, status: "captured", violations: axe.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, tags: v.tags })), incomplete: axe.incomplete.length, pageErrors: errors })
    } catch (error) {
      results.push({ id, mode, theme, width, status: "unavailable", error: String(error), pageErrors: errors })
    } finally { await context.close() }
  }
} finally { await browser.close() }
await writeFile(resolve(output, "summary.json"), JSON.stringify({ results }, null, 2))
process.stdout.write(JSON.stringify({ output, results }) + "\n")
if (results.some(r => r.status !== "captured")) process.exitCode = 1
