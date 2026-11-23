import { spawn } from "node:child_process"
import { writeFile } from "node:fs/promises"
import { createRequire } from "node:module"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { chromium, expect } from "@playwright/test"

const root = fileURLToPath(new URL("../../../..", import.meta.url))
const require = createRequire(join(root, "packages/@liquidify/react/package.json"))
const { default: AxeBuilder } = await import(require.resolve("@axe-core/playwright"))
const fixture = process.argv[2]
const sourceDirectory = process.argv[3] ?? "examples"
if (!fixture || !["examples", "evaluation"].includes(sourceDirectory))
  throw new Error("Expected packed consumer directory and examples or evaluation")
await writeFile(
  join(fixture, "index.html"),
  '<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1"><title>Liquidify acceptance</title><link rel="stylesheet" href="/acceptance.css"></head><body><div id="root"></div><script type="module" src="/main.tsx"></script></body></html>',
)
await writeFile(
  join(fixture, "acceptance.css"),
  ":root { color-scheme: light dark; background: Canvas; color: CanvasText; }",
)
await writeFile(
  join(fixture, "main.tsx"),
  `import { createRoot } from 'react-dom/client';
import { Theme } from '@liquidify/react';
import { SaveAction } from './${sourceDirectory}/button';import { ProfileForm } from './${sourceDirectory}/form';import { DeliveryPicker } from './${sourceDirectory}/picker';import { ReviewDialog } from './${sourceDirectory}/dialog';import { SettingsLayout } from './${sourceDirectory}/navigation';import { ThemedAction } from './${sourceDirectory}/theme';
const params=new URLSearchParams(location.search);const name=params.get('example')??'button';const examples={button:SaveAction,form:ProfileForm,picker:DeliveryPicker,dialog:ReviewDialog,navigation:SettingsLayout,theme:ThemedAction};const Example=examples[name];
createRoot(document.getElementById('root')!).render(<Theme type={params.get('theme')==='dark'?'dark':'light'}>{name==='navigation'?null:<header><h1>Liquidify acceptance</h1></header>}{name==='navigation'?<Example/>:<main><Example/></main>}</Theme>);`,
)
const server = spawn(
  process.execPath,
  [join(fixture, "node_modules/vite/bin/vite.js"), "--host", "127.0.0.1", "--port", "4178", "--strictPort"],
  { cwd: fixture, stdio: "pipe" },
)
let logs = ""
server.stderr.on("data", (d) => {
  logs += d
})
server.stdout.on("data", (d) => {
  logs += d
})
let browser
const results = []
try {
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      if ((await fetch("http://127.0.0.1:4178")).ok) break
    } catch {}
    await new Promise((r) => setTimeout(r, 100))
    if (attempt === 99) throw new Error(logs)
  }
  browser = await chromium.launch({ headless: true })
  for (const width of [390, 1280])
    for (const theme of ["light", "dark"])
      for (const example of ["button", "form", "picker", "dialog", "navigation", "theme"]) {
        const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: theme })
        const page = await context.newPage()
        const errors = []
        const audits = []
        page.on("pageerror", (e) => errors.push(e.message))
        const audit = async (state) => {
          const result = await new AxeBuilder({ page }).analyze()
          audits.push({
            state,
            violations: result.violations.map((v) => ({
              id: v.id,
              impact: v.impact,
              nodes: v.nodes.map((n) => ({ target: n.target, failureSummary: n.failureSummary })),
            })),
          })
        }
        try {
          await page.goto(`http://127.0.0.1:4178/?example=${example}&theme=${theme}`)
          await page.locator("[data-lq-theme]").first().waitFor()
          if (example === "form") {
            await page.getByRole("textbox", { name: "Name" }).fill("Ada")
            await expect(page.getByRole("textbox", { name: "Name" })).toHaveValue("Ada")
            await expect(page.locator("form")).toHaveCount(1)
        await page.locator("form").evaluate(form => {
          form.dataset.acceptanceSubmissions = "0"
          form.addEventListener("submit", () => { form.dataset.acceptanceSubmissions = String(Number(form.dataset.acceptanceSubmissions) + 1) })
        })
        await page.getByRole("textbox", { name: "Name" }).press("Enter")
        await expect(page.locator("form")).toHaveAttribute("data-acceptance-submissions", "1")

          }
          if (example === "picker") {
            await page.getByRole("radio", { name: "Standard" }).focus()
            await page.keyboard.press("ArrowDown")
            await expect(page.getByRole("radio", { name: "Express" })).toBeChecked()
          }
          if (example === "dialog") {
            const trigger = page.getByRole("button", { name: "Review changes" })
            await trigger.click()
            await expect(page.getByRole("dialog")).toBeVisible()
            await audit("open")
            await page.keyboard.press("Escape")
            await expect(page.getByRole("dialog")).toHaveCount(0)
            await expect(trigger).toBeFocused()
        await trigger.click()
        await page.getByRole("button", { name: "Confirm", exact: true }).click()
        await expect(page.getByRole("dialog")).toHaveCount(0)
        await expect(trigger).toBeFocused()

          }
          await page.locator("body").evaluate(body => { body.tabIndex = -1; body.focus() })
      await page.keyboard.press("Tab")
      await expect(page.locator(":focus")).toBeVisible()
      expect(await page.locator(":focus").evaluate(element => element.tagName)).not.toBe("BODY")
      await audit("rest")
          expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
        } catch (error) {
          errors.push(error.message)
        }
        const passed = errors.length === 0 && audits.length > 0 && audits.every((a) => a.violations.length === 0)
        results.push({ example, theme, width, passed, errors, audits })
        await context.close()
      }
  await writeFile(
    join(fixture, `${sourceDirectory}-browser-results.json`),
    `${JSON.stringify({ sourceDirectory, browserVersion: browser.version(), nodeVersion: process.version, results }, null, 2)}\n`,
  )
  const failures = results.filter((r) => !r.passed)
  console.log(`${results.length - failures.length}/${results.length} ${sourceDirectory} browser scenarios passed`)
  for (const result of failures) console.error(JSON.stringify(result))
  if (failures.length) process.exitCode = 1
} finally {
  await browser?.close()
  server.kill()
}
