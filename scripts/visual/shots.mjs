#!/usr/bin/env node
/**
 * shots.mjs — `pnpm component:shots <name>`: render a component's Storybook
 * matrix to refs/out/<name>/ for the visual-grade phase and humans (C1 / F-12).
 *
 * The matrix is the component's OWN exported stories (the curated state/size/
 * variant set) × {light, dark}. Reading stories from Storybook's /index.json
 * keeps it robust — no fragile .stories.tsx parsing, no hardcoded per-component
 * matrix. Output filenames are deterministic: <story-id>--<theme>.png.
 *
 * Usage:
 *   pnpm component:shots <name> [--theme light|dark|both] [--out <dir>]
 *                               [--url <baseURL>] [--no-server] [--dry-run]
 *
 * Reuses the playwright.config.ts contract: Storybook on http://localhost:6006,
 * stories at /iframe.html?id=<id>&viewMode=story, LabDecorator theme via the
 * `globals=labTheme:<theme>` query param. If :6006 is not already up, it spawns
 * `pnpm --filter @liquidify/playground dev` and tears it down on exit.
 */
import { chromium } from "@playwright/test"
import { spawn } from "node:child_process"
import { existsSync, mkdirSync } from "node:fs"
import { get } from "node:http"
import { join } from "node:path"

const DEFAULT_URL = "http://localhost:6006"

function parseArgs(argv) {
  const a = { name: undefined, theme: "both", out: undefined, url: DEFAULT_URL, server: true, dryRun: false }
  for (let i = 0; i < argv.length; i++) {
    const t = argv[i]
    if (t === "--theme") a.theme = argv[++i]
    else if (t === "--out") a.out = argv[++i]
    else if (t === "--url") a.url = argv[++i]
    else if (t === "--no-server") a.server = false
    else if (t === "--dry-run") a.dryRun = true
    else if (!t.startsWith("-") && !a.name) a.name = t
  }
  return a
}

function httpGet(url) {
  return new Promise((resolve, reject) => {
    const req = get(url, (res) => {
      let body = ""
      res.on("data", (c) => (body += c))
      res.on("end", () => resolve({ status: res.statusCode, body }))
    })
    req.on("error", reject)
    req.setTimeout(2000, () => req.destroy(new Error("timeout")))
  })
}

async function isUp(url) {
  try {
    const r = await httpGet(`${url}/index.json`)
    return r.status === 200
  } catch {
    return false
  }
}

async function waitForServer(url, timeoutMs) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (await isUp(url)) return true
    await new Promise((r) => setTimeout(r, 1500))
  }
  return false
}

/** Story ids whose title's last segment matches <name> (Controls/Toggle, Components/Button, …). */
async function storyIdsFor(url, name) {
  const { body } = await httpGet(`${url}/index.json`)
  const index = JSON.parse(body)
  const entries = Object.values(index.entries ?? index.stories ?? {})
  const want = name.toLowerCase()
  return entries
    .filter((e) => e.type === undefined || e.type === "story")
    .filter((e) => {
      const title = String(e.title ?? "").toLowerCase()
      const leaf = title.split("/").pop()
      return leaf === want || title === `controls/${want}` || title === `components/${want}`
    })
    .map((e) => e.id)
    .sort()
}

async function main() {
  const args = parseArgs(process.argv.slice(2))
  if (!args.name) {
    console.error("usage: pnpm component:shots <name> [--theme light|dark|both] [--no-server] [--dry-run]")
    process.exit(1)
  }
  const themes = args.theme === "both" ? ["light", "dark"] : [args.theme]
  const outDir = args.out ?? join("refs", "out", args.name)

  let server
  if (args.server && !(await isUp(args.url))) {
    console.log(`starting storybook (${args.url})…`)
    server = spawn("pnpm", ["--filter", "@liquidify/playground", "dev"], { stdio: "ignore" })
    if (!(await waitForServer(args.url, 120_000))) {
      server?.kill()
      console.error("storybook did not come up within 120s")
      process.exit(1)
    }
  }

  try {
    const ids = await storyIdsFor(args.url, args.name)
    if (ids.length === 0) {
      console.error(`no stories found for "${args.name}" in ${args.url}/index.json`)
      process.exit(1)
    }
    console.log(`${args.name}: ${ids.length} stor${ids.length === 1 ? "y" : "ies"} × ${themes.length} theme(s)`)

    if (args.dryRun) {
      for (const id of ids) for (const t of themes) console.log(`  [dry-run] ${id}--${t}.png`)
      return
    }

    mkdirSync(outDir, { recursive: true })
    const browser = await chromium.launch()
    // Tall viewport so the first StorySection (States & Content) is above the
    // fold when the iframe story loads; fullPage: true captures the rest below.
    const page = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 1024, height: 900 } })
    let n = 0
    for (const id of ids) {
      for (const theme of themes) {
        const url = `${args.url}/iframe.html?id=${id}&viewMode=story&globals=labTheme:${theme}`
        await page.goto(url, { waitUntil: "networkidle" })
        // Scroll to top so the first StorySection is always the capture origin.
        await page.evaluate(() => window.scrollTo(0, 0))
        await page.waitForTimeout(250) // let the glass settle
        const file = join(outDir, `${id}--${theme}.png`)
        await page.screenshot({ path: file, fullPage: true })
        console.log(`  ✓ ${file}`)
        n++
      }
    }
    await browser.close()
    console.log(`\nrendered ${n} shot(s) to ${outDir}/`)
  } finally {
    server?.kill()
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
