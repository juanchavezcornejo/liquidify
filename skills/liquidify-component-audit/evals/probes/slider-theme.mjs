// Focused computed-token probe. This does not replace full component screenshots.
import { createRequire } from "node:module"
import { readFile, writeFile } from "node:fs/promises"
import { resolve } from "node:path"
const root = resolve(process.argv[2])
const require = createRequire(resolve(root, "package.json"))
const { chromium } = require("@playwright/test")
const css = await readFile(resolve(root, "packages/@liquidify/react/src/styles.css"), "utf8")
const declaration = css.match(/--lq-slider-track-inactive-bg: light-dark\([\s\S]*?\n  \);/)?.[0]
if (!declaration) throw new Error("Slider material declaration missing")
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  const results = []
  for (const theme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme: theme })
    await page.setContent(`<style>:root{color-scheme:light dark;--lq-color-system-gray-3-default-light:rgb(209,209,214);--lq-color-system-gray-3-default-dark:rgb(72,72,74)}.probe{${declaration}background:var(--lq-slider-track-inactive-bg);width:200px;height:24px}</style><div class="probe"></div>`)
    const actual = await page.locator(".probe").evaluate(el => getComputedStyle(el).backgroundColor)
    const expected = theme === "light" ? "rgb(209, 209, 214)" : "rgb(72, 72, 74)"
    results.push({ theme, actual, expected, pass: actual === expected })
    await page.screenshot({ path: resolve(root, `audit-evidence/themes/${theme}.png`) })
  }
  const result = { browser: browser.version(), scope: "actual CSS declaration with fixed token inputs; not complete Slider rendering", results }
  await writeFile(resolve(root, "audit-evidence/themes/result.json"), JSON.stringify(result, null, 2))
  process.stdout.write(JSON.stringify(result) + "\n")
  if (results.some(r => !r.pass)) process.exitCode = 1
} finally {
  await browser.close()
}
