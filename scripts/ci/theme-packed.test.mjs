// Mutation-Probe: replacing Theme's scheme expression with "light" must fail system, dark, portal and nested-color assertions.

import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { createServer } from "node:http"
import { createRequire } from "node:module"
import { tmpdir } from "node:os"
import { dirname, extname, join, resolve } from "node:path"
import { after, before, test } from "node:test"
import { fileURLToPath } from "node:url"
import { chromium, firefox, webkit } from "@playwright/test"
import { build } from "esbuild"
import { copyCiPack, packDirectory } from "./ci-packs.mjs"

const repository = resolve(dirname(fileURLToPath(import.meta.url)), "../..")
const AxeBuilder = createRequire(join(repository, "packages/@liquidify/react/package.json"))(
  "@axe-core/playwright",
).default
// biome-ignore lint/suspicious/noUndeclaredEnvVars: optional caller-owned directory retains browser and package evidence.
const retained = process.env.LIQUIDIFY_THEME_FIXTURE
const fixture = retained ? resolve(retained) : mkdtempSync(join(tmpdir(), "liquidify-theme-packed-"))
const command = (args, cwd = fixture) =>
  execFileSync("pnpm", args, {
    cwd,
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
    env: { ...process.env, npm_config_ignore_scripts: "true" },
  })
let server, url
before(async () => {
  mkdirSync(join(fixture, "vendor"), { recursive: true })
  const dependencies = { react: "19.2.8", "react-dom": "19.2.8" },
    overrides = {}
  for (const name of ["tokens", "motion", "glass", "react"]) {
    if (packDirectory) copyCiPack(join(repository, "packages/@liquidify", name), join(fixture, "vendor"))
    else command(["pack", "--pack-destination", join(fixture, "vendor")], join(repository, "packages/@liquidify", name))
    const { version } = JSON.parse(readFileSync(join(repository, "packages/@liquidify", name, "package.json")))
    dependencies[`@liquidify/${name}`] = `file:./vendor/liquidify-${name}-${version}.tgz`
    if (name !== "react") overrides[`@liquidify/${name}`] = dependencies[`@liquidify/${name}`]
  }
  writeFileSync(
    join(fixture, "package.json"),
    JSON.stringify(
      {
        name: "theme-packed-regression",
        private: true,
        type: "module",
        dependencies,
        devDependencies: { "@types/react": "19.2.17", "@types/react-dom": "19.1.0" },
        pnpm: { overrides },
      },
      null,
      2,
    ),
  )
  command(["install", "--ignore-workspace", "--ignore-scripts", "--no-frozen-lockfile"])
  writeFileSync(join(fixture, "fixture.tsx"), readFileSync(join(repository, "tests/__fixtures__/theme-consumer.tsx")))
  writeFileSync(
    join(fixture, "types.tsx"),
    `import React from 'react';import{Theme,THEME_SCHEMES,useThemeContext,type ThemeScheme,type ThemeProps,type ThemeContextValue}from'@liquidify/react';
const scheme:ThemeScheme=THEME_SCHEMES[0];const props:ThemeProps={type:scheme,children:'text'};const context:ThemeContextValue={type:scheme};const hook:()=>ThemeContextValue|null=useThemeContext;
const valid=<><Theme/><Theme type="dark">text</Theme><Theme type="system"><input/></Theme></>;
// @ts-expect-error invalid scheme
const badScheme=<Theme type="auto"/>;
// @ts-expect-error provider has no DOM ref contract
const badRef=<Theme ref={React.createRef<HTMLDivElement>()}/>;
// @ts-expect-error no native passthrough contract
const badId=<Theme id="native"/>;
// @ts-expect-error no polymorphic slot contract
const badSlot=<Theme asChild/>;
// @ts-expect-error context remains readonly
context.type='dark';`,
  )
  command(
    [
      "exec",
      "tsc",
      "--ignoreConfig",
      "--noEmit",
      "--strict",
      "--skipLibCheck",
      "--jsx",
      "react-jsx",
      "--target",
      "ES2022",
      "--module",
      "esnext",
      "--moduleResolution",
      "bundler",
      join(fixture, "types.tsx"),
      join(fixture, "fixture.tsx"),
    ],
    repository,
  )
  writeFileSync(
    join(fixture, "server.tsx"),
    `import React from 'react';import {renderToString} from 'react-dom/server';import {writeFileSync} from 'node:fs';import App from './fixture';writeFileSync(${JSON.stringify(join(fixture, "markup.txt"))},renderToString(<App/>));`,
  )
  await build({
    entryPoints: [join(fixture, "server.tsx")],
    bundle: true,
    platform: "node",
    format: "esm",
    packages: "external",
    jsx: "automatic",
    outfile: join(fixture, "server.mjs"),
  })
  execFileSync(process.execPath, [join(fixture, "server.mjs")], { cwd: fixture })
  const css = `html{color-scheme:light dark}body{background:Canvas;color:CanvasText;font-family:system-ui}main{display:grid;gap:.75rem;max-width:100%}.theme-test-panel{display:grid;gap:.75rem;padding:1rem;background:Canvas;overflow-wrap:anywhere}input,button{font:inherit;max-width:100%;box-sizing:border-box}button:not([class]){appearance:none;background:Canvas;color:CanvasText;border:1px solid currentColor}label{display:grid}input{min-width:0;width:100%}`
  writeFileSync(join(fixture, "fixture.css"), css)
  for (const mode of ["production", "development"]) {
    const render =
      mode === "production"
        ? "hydrateRoot(document.getElementById('root'),<React.StrictMode><App/></React.StrictMode>,{onRecoverableError:e=>window.themeHydrationErrors.push(String(e))})"
        : "createRoot(document.getElementById('root')).render(<React.StrictMode><App/></React.StrictMode>)"
    const browserSource = `import React from 'react';import{hydrateRoot,createRoot}from'react-dom/client';import App from './fixture';import '@liquidify/react/styles.css';import './fixture.css';window.themeHydrationErrors=[];${render};`
    writeFileSync(join(fixture, `${mode}.tsx`), browserSource)
    await build({
      entryPoints: [join(fixture, `${mode}.tsx`)],
      bundle: true,
      jsx: "automatic",
      format: "esm",
      minify: mode === "production",
      platform: "browser",
      target: "es2022",
      define: { "process.env.NODE_ENV": JSON.stringify(mode) },
      outfile: join(fixture, `${mode}.js`),
      logLevel: "silent",
    })
    writeFileSync(
      join(fixture, `${mode}.html`),
      `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Theme packed regression</title><link rel="stylesheet" href="/${mode}.css"></head><body><div id="root">${mode === "production" ? readFileSync(join(fixture, "markup.txt"), "utf8") : ""}</div><script type="module" src="/${mode}.js"></script></body></html>`,
    )
  }
  server = createServer((request, response) => {
    const path = resolve(fixture, `.${request.url.split("?")[0]}`)
    if (!path.startsWith(`${fixture}/`)) {
      response.writeHead(403).end()
      return
    }
    try {
      response.setHeader(
        "Content-Type",
        { ".js": "text/javascript", ".css": "text/css", ".html": "text/html" }[extname(path)] ?? "text/plain",
      )
      response.end(readFileSync(path))
    } catch {
      response.writeHead(404).end()
    }
  })
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve))
  url = `http://127.0.0.1:${server.address().port}`
})
after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve))
  if (!retained) rmSync(fixture, { recursive: true, force: true })
})

test("packed declarations distinguish provider defaults from document inheritance", () => {
  const declaration = readFileSync(join(fixture, "node_modules/@liquidify/glass/dist/Theme.d.ts"), "utf8")
  assert.doesNotMatch(declaration, /components then assume the `"light"` default|components\s+default to light/)
  assert.ok(readFileSync(join(fixture, "markup.txt"), "utf8").includes('data-testid="outside"'))
})

for (const [name, engine] of Object.entries({ chromium, webkit, firefox }))
  test(`${name}: packed Theme preserves state and actual styles across scopes, system, portals and lifecycle`, async () => {
    const browser = await engine.launch({ headless: true })
    try {
      const context = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1280, height: 900 } })
      context.setDefaultTimeout(15_000)
      const page = await context.newPage(),
        errors = []
      page.on("pageerror", (error) => errors.push(String(error)))
      page.on("console", (message) => {
        if (message.type() === "error" && !message.text().includes("favicon")) errors.push(message.text())
      })
      await page.goto(`${url}/production.html`)
      await page.waitForFunction(() => !!window.themeTest)
      const byId = (id) => page.getByTestId(id)
      assert.equal(await byId("outside").textContent(), "none")
      assert.equal(await byId("current").getAttribute("data-shared"), "true")
      assert.deepEqual(await page.evaluate(() => window.themeHydrationErrors), [])
      const styles = async (id) =>
        byId(id).evaluate((node) => {
          const s = getComputedStyle(node)
          return { color: s.color, background: s.backgroundColor, scheme: s.colorScheme }
        })
      const system = []
      for (const scheme of ["light", "dark"]) {
        await page.emulateMedia({ colorScheme: scheme })
        system.push({
          scheme,
          unscoped: await styles("unscoped"),
          explicit: await styles("explicit-default"),
          system: await styles("system-text"),
        })
        assert.equal((await styles("unscoped")).color, scheme === "light" ? "rgb(0, 0, 0)" : "rgb(255, 255, 255)")
        assert.equal((await styles("explicit-default")).color, "rgb(0, 0, 0)")
        assert.equal((await styles("system-text")).color, scheme === "light" ? "rgb(0, 0, 0)" : "rgb(255, 255, 255)")
        assert.equal(await byId("system-context").textContent(), "system")
      }
      const input = byId("first")
      await input.fill("retained draft")
      await input.focus()
      await input.evaluate((node) => {
        node.setSelectionRange(2, 7)
        window.originalThemeDraft = node
      })
      const mounts = await byId("mounts").textContent()
      await page.evaluate(() => window.themeTest.setType("dark"))
      await page.waitForFunction(() => document.querySelector('[data-testid="current"]').textContent === "dark")
      assert.equal(
        await input.evaluate((node) => node === window.originalThemeDraft && node === document.activeElement),
        true,
      )
      assert.equal(await input.inputValue(), "retained draft")
      assert.deepEqual(await input.evaluate((node) => [node.selectionStart, node.selectionEnd]), [2, 7])
      await page.evaluate(() => window.themeTest.setReverse(true))
      await page.waitForFunction(
        () => document.querySelectorAll('[data-testid="scope"] input')[1].dataset.testid === "second",
      )
      assert.equal(await input.evaluate((node) => node === window.originalThemeDraft), true)
      assert.equal(await input.inputValue(), "retained draft")
      assert.equal(await byId("mounts").textContent(), mounts)
      await page.evaluate(() => window.themeTest.reveal())
      await byId("later").waitFor()
      assert.equal(await byId("later").textContent(), "dark")
      assert.equal((await styles("nested-dark")).color, "rgb(255, 255, 255)")
      assert.equal((await styles("nested-light")).color, "rgb(0, 0, 0)")
      assert.equal((await styles("custom-token")).color, "rgb(254, 220, 186)")
      await byId("caller-draft").fill("parent retained")
      await page.getByRole("button", { name: "Toggle custom portal" }).click()
      assert.equal((await styles("custom-portal")).scheme, "dark")
      await page.getByRole("button", { name: "Toggle custom portal" }).click()
      await page.getByRole("button", { name: "Open Theme dialog" }).click()
      await byId("portal-draft").fill("active portal draft")
      await byId("portal-draft").focus()
      await page.evaluate(() => window.themeTest.setType("light"))
      await page.waitForFunction(() => document.querySelector('[data-testid="dialog-context"]').textContent === "light")
      assert.equal(await byId("portal-draft").inputValue(), "active portal draft")
      assert.equal(await byId("portal-draft").evaluate((node) => node === document.activeElement), true)
      assert.equal(await page.getByRole("dialog").evaluate((node) => getComputedStyle(node).colorScheme), "light")
      // Active target unmount intentionally removes its own descendants and cleans the overlay.
      await page.evaluate(() => window.themeTest.setVisible(false))
      await page.locator('[role="dialog"]').waitFor({ state: "detached" })
      assert.equal(await byId("scope").count(), 0)
      assert.equal(await page.locator('[aria-modal="true"]').count(), 0)
      await page.evaluate(() => {
        window.themeTest.setOpen(false)
        window.themeTest.setVisible(true)
      })
      await input.waitFor()
      assert.equal(await input.inputValue(), "seed")
      assert.equal(await byId("caller-draft").inputValue(), "parent retained")
      const modes = []
      for (const mode of ["normal", "os-increased", "app-increased", "forced-colors"])
        for (const theme of ["light", "dark"])
          for (const width of [320, 1280]) {
            await page.setViewportSize({ width, height: 900 })
            await page.emulateMedia({
              colorScheme: theme,
              contrast: mode === "os-increased" ? "more" : "no-preference",
              forcedColors: mode === "forced-colors" ? "active" : "none",
            })
            await page.evaluate(
              ({ theme, mode }) => {
                window.themeTest.setType(theme)
                window.themeTest.setContrast(mode === "app-increased")
              },
              { theme, mode },
            )
            await page.waitForFunction(
              ({ theme, mode }) =>
                document.querySelector('[data-testid="current"]').textContent === theme &&
                document.querySelector('[data-testid="contrast-surface"]').getAttribute("data-glass-contrast") ===
                  (mode === "app-increased" ? "on" : null),
              { theme, mode },
            )
            const measured = await page.evaluate(() => ({
              activation: {
                os: matchMedia("(prefers-contrast:more)").matches,
                forced: matchMedia("(forced-colors:active)").matches,
                app: document.querySelector('[data-testid="contrast-surface"]').getAttribute("data-glass-contrast"),
              },
              styles: ["scope", "text", "first", "contrast-surface", "custom-token"].map((id) => {
                const element = document.querySelector(`[data-testid="${id}"]`),
                  s = getComputedStyle(element)
                return {
                  id,
                  color: s.color,
                  background: s.backgroundColor,
                  scheme: s.colorScheme,
                  border: s.borderColor,
                  outline: s.outlineColor,
                  ancestors: [
                    ...(function* () {
                      let e = element
                      while (e.parentElement) {
                        e = e.parentElement
                        yield e
                      }
                    })(),
                  ].map((e) => ({
                    tag: e.tagName,
                    background: getComputedStyle(e).backgroundColor,
                    scheme: getComputedStyle(e).colorScheme,
                  })),
                }
              }),
              viewport: { width: innerWidth, scrollWidth: document.documentElement.scrollWidth },
            }))
            const axe = await new AxeBuilder({ page }).analyze()
            modes.push({ mode, theme, width, ...measured, axe })
            // Keep incomplete contrast checks in the full receipt; an empty violation list is not WCAG certification.
            assert.deepEqual(axe.violations, [], `${name}/${mode}/${theme}/${width}: automated violations`)
            if (retained)
              await page.screenshot({ path: join(fixture, `${name}-${mode}-${theme}-${width}.png`), fullPage: true })
          }
      writeFileSync(join(fixture, `${name}-modes.json`), JSON.stringify(modes, null, 2))
      await page.goto(`${url}/development.html`)
      await page.waitForFunction(
        () => !!window.themeTest && document.querySelector('[data-testid="mounts"]').textContent === "4",
      )
      assert.equal(await byId("cleanups").textContent(), "2")
      await byId("first").fill("strict draft")
      await page.evaluate(() => window.themeTest.setType("dark"))
      await page.waitForFunction(() => document.querySelector('[data-testid="current"]').textContent === "dark")
      assert.equal(await byId("first").inputValue(), "strict draft")
      assert.equal(await byId("mounts").textContent(), "4")
      await page.evaluate(() => window.themeTest.setVisible(false))
      await byId("scope").waitFor({ state: "detached" })
      assert.equal(await byId("cleanups").textContent(), "4")
      assert.deepEqual(await page.evaluate(() => window.themeHydrationErrors), [])
      assert.deepEqual(errors, [])
      writeFileSync(
        join(fixture, `${name}.json`),
        JSON.stringify(
          {
            browser: browser.version(),
            system,
            errors,
            productionHydrated: true,
            developmentStrictMode: { mounts: 4, cleanups: 4 },
            retainedOnSchemeChange: true,
            resetOnUnmount: true,
          },
          null,
          2,
        ),
      )
      await context.close()
    } finally {
      await browser.close()
    }
  })
