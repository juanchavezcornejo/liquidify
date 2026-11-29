// Mutation-Probe: removing the scoped stylesheet export fails public resolution;
// removing row serialization changes pre-hydration geometry in the browser test.
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs"
import { createServer } from "node:http"
import { createRequire } from "node:module"
import { tmpdir } from "node:os"
import { dirname, extname, join, resolve } from "node:path"
import { after, before, test } from "node:test"
import { fileURLToPath, pathToFileURL } from "node:url"
import { gzipSync } from "node:zlib"
import { chromium, firefox, webkit } from "@playwright/test"
import { build as esbuild } from "esbuild"

const repository = resolve(dirname(fileURLToPath(import.meta.url)), "../..")
// biome-ignore lint/suspicious/noUndeclaredEnvVars: retain disposable fixtures for review and evidence.
const retained = process.env.LIQUIDIFY_TEXT_FIELD_FIXTURE
const fixture = retained ? resolve(retained) : mkdtempSync(join(tmpdir(), "liquidify-text-field-packed-"))
// biome-ignore lint/suspicious/noUndeclaredEnvVars: preserve the invoking pnpm and Node runtime.
const pnpmCli = process.env.npm_execpath
const command = (args, cwd = repository) =>
  execFileSync(pnpmCli ? process.execPath : "corepack", pnpmCli ? [pnpmCli, ...args] : ["pnpm", ...args], {
    cwd,
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  })
const text = "one\ntwo\nthree\nfour\nfive\nsix\nseven\neight"
let server
let origin
const results = {}

before(async () => {
  command(["--filter", "@liquidify/react...", "build"])
  mkdirSync(join(fixture, "vendor"), { recursive: true })
  const dependencies = { react: "19.2.8", "react-dom": "19.2.8", next: "^15.0.0" }
  const overrides = {}
  for (const name of ["tokens", "motion", "glass", "react"]) {
    const directory = join(repository, "packages/@liquidify", name)
    execFileSync(
      pnpmCli ? process.execPath : "corepack",
      [...(pnpmCli ? [pnpmCli] : ["pnpm"]), "pack", "--pack-destination", join(fixture, "vendor")],
      {
        cwd: directory,
        encoding: "utf8",
        maxBuffer: 32 * 1024 * 1024,
        env: { ...process.env, npm_config_ignore_scripts: "true" },
      },
    )
    const manifest = JSON.parse(readFileSync(join(directory, "package.json"), "utf8"))
    const archive = `file:./vendor/liquidify-${name}-${manifest.version}.tgz`
    dependencies[`@liquidify/${name}`] = archive
    if (name !== "react") overrides[`@liquidify/${name}`] = archive
  }
  writeFileSync(
    join(fixture, "package.json"),
    JSON.stringify(
      {
        name: "text-field-packed-regression",
        private: true,
        type: "module",
        packageManager: "pnpm@9.15.9",
        dependencies,
        devDependencies: {
          vite: "^6.0.0",
          typescript: "^5.7.0",
          "@types/node": "^22.0.0",
          "@types/react": "^19.2.0",
          "@types/react-dom": "^19.2.0",
        },
        pnpm: { overrides },
      },
      null,
      2,
    ),
  )
  command(["install", "--ignore-workspace", "--no-frozen-lockfile"], fixture)
  const surface = `"use client";
import React,{useState,useEffect}from'react';import{TextField}from'@liquidify/react/text-field';import{TextEditor}from'@liquidify/react/text-editor';import{Theme}from'@liquidify/glass';
export function Surface({initialSizing='relative'}:{initialSizing?:'fixed'|'relative'|'content'}){const[value,setValue]=useState('seed'),[bounds,setBounds]=useState([2,4]),[sizing,setSizing]=useState(initialSizing),[single,setSingle]=useState(false);
useEffect(()=>{(window as unknown as {packedReady:boolean}).packedReady=true},[]);return <Theme type="system"><main><h1>Packed text surfaces</h1>
<form onReset={()=>setValue('seed')}><TextField aria-label="Uncontrolled" defaultValue="seed"/><TextField aria-label="Controlled" value={value} onChange={setValue}/><button type="reset">Reset</button></form>
{single?<TextField aria-label="Bounded field"/>:<TextField multiline aria-label="Bounded field" sizing={sizing} minLines={bounds[0]} maxLines={bounds[1]} defaultValue={${JSON.stringify(text)}}/>}
<TextEditor aria-label="Bounded editor" sizing={sizing} minLines={bounds[0]} maxLines={bounds[1]} defaultValue={${JSON.stringify(text)}}/>
<button onClick={()=>setBounds([3,5])}>Update bounds</button><button onClick={()=>setBounds([])}>Remove bounds</button><button onClick={()=>setSingle(true)}>Single line</button>
<button onClick={()=>setSizing('fixed')}>Fixed</button><button onClick={()=>setSizing('content')}>Content</button></main></Theme>}
export function ScopedSurface(){return <main><h1>Scoped TextField</h1><TextField aria-label="Scoped field" defaultValue="seed"/><TextField aria-label="Scoped notes" multiline minLines={2} maxLines={4} defaultValue={${JSON.stringify(text)}}/></main>}`
  writeFileSync(join(fixture, "Surface.tsx"), surface)
  await esbuild({
    entryPoints: [join(fixture, "Surface.tsx")],
    bundle: true,
    packages: "external",
    platform: "node",
    format: "esm",
    jsx: "automatic",
    outfile: join(fixture, "server.mjs"),
  })
  const require = createRequire(join(fixture, "package.json"))
  const React = require("react")
  const { renderToString } = require("react-dom/server")
  const { Surface, ScopedSurface } = await import(pathToFileURL(join(fixture, "server.mjs")))
  mkdirSync(join(fixture, "vite"))
  for (const mode of ["relative", "fixed", "content"]) {
    const html = renderToString(React.createElement(Surface, { initialSizing: mode }))
    writeFileSync(
      join(fixture, "vite", mode === "relative" ? "index.html" : `${mode}.html`),
      `<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Packed TextField</title></head><body data-sizing="${mode}"><div id="root">${html}</div><script type="module" src="./main.tsx"></script></body></html>`,
    )
  }
  writeFileSync(
    join(fixture, "vite/main.tsx"),
    `import React from'react';import{hydrateRoot}from'react-dom/client';import{Surface}from'../Surface';import'@liquidify/react/styles.css';hydrateRoot(document.getElementById('root')!,<Surface initialSizing={document.body.dataset.sizing as 'fixed'|'relative'|'content'}/>,{onRecoverableError:e=>(window.hydrationErrors??=[]).push(String(e))});`,
  )
  writeFileSync(
    join(fixture, "vite/scoped.html"),
    `<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Scoped TextField</title></head><body><div id="root">${renderToString(React.createElement(ScopedSurface))}</div><script type="module" src="./scoped.tsx"></script></body></html>`,
  )
  writeFileSync(
    join(fixture, "vite/scoped.tsx"),
    `import React from'react';import{hydrateRoot}from'react-dom/client';import{ScopedSurface}from'../Surface';import'@liquidify/react/text-field/styles.css';hydrateRoot(document.getElementById('root')!,<ScopedSurface/>);`,
  )
  writeFileSync(
    join(fixture, "vite/vite.config.mjs"),
    `export default{base:'./',esbuild:{jsx:'automatic'},build:{minify:'esbuild',rollupOptions:{input:['index.html','fixed.html','content.html','scoped.html'].map(f=>new URL(f,import.meta.url).pathname)}}}`,
  )
  command(["exec", "vite", "build", join(fixture, "vite")], fixture)
  mkdirSync(join(fixture, "next/app"), { recursive: true })
  writeFileSync(join(fixture, "next/package.json"), '{"private":true,"type":"module"}')
  writeFileSync(
    join(fixture, "next/tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        target: "ES2022",
        module: "esnext",
        moduleResolution: "bundler",
        jsx: "preserve",
        strict: true,
        noEmit: true,
        esModuleInterop: true,
        skipLibCheck: true,
        plugins: [{ name: "next" }],
      },
      include: ["next-env.d.ts", ".next/types/**/*.ts", "app/**/*.tsx", "../Surface.tsx"],
      exclude: ["node_modules"],
    }),
  )
  writeFileSync(
    join(fixture, "next/next.config.mjs"),
    'export default{output:"export",trailingSlash:true,experimental:{externalDir:true}}',
  )
  writeFileSync(
    join(fixture, "next/app/layout.tsx"),
    'export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}',
  )
  writeFileSync(
    join(fixture, "next/app/page.tsx"),
    'import "@liquidify/react/styles.css";import{Surface}from"../../Surface";export default function Page(){return <Surface/>}',
  )
  mkdirSync(join(fixture, "next/app/scoped"))
  writeFileSync(
    join(fixture, "next/app/scoped/page.tsx"),
    'import "@liquidify/react/text-field/styles.css";import{ScopedSurface}from"../../../Surface";export default function Page(){return <ScopedSurface/>}',
  )
  command(["exec", "next", "build", join(fixture, "next")], fixture)
  server = createServer((request, response) => {
    const pathname = new URL(request.url, "http://localhost").pathname
    const nextPage = pathname.startsWith("/next/")
    const next = nextPage || pathname.startsWith("/_next/")
    const root = join(fixture, next ? "next/out" : "vite/dist")
    let path = resolve(root, `.${nextPage ? pathname.slice(5) : pathname}`)
    try {
      if (!path.startsWith(`${root}/`) && path !== root) throw new Error("Path outside fixture")
      if (statSync(path).isDirectory()) path = join(path, "index.html")
      response.setHeader(
        "Content-Type",
        { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" }[
          extname(path)
        ] ?? "application/octet-stream",
      )
      response.end(readFileSync(path))
    } catch {
      response.statusCode = 404
      response.end("Not found")
    }
  })
  await new Promise((ready) => server.listen(0, "127.0.0.1", ready))
  origin = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  if (server) await new Promise((done) => server.close(done))
  if (retained) writeFileSync(join(fixture, "browser-results.json"), JSON.stringify(results, null, 2))
  else rmSync(fixture, { recursive: true, force: true })
})

test("public root/subpath imports and scoped CSS work in an installed packed consumer", async () => {
  writeFileSync(
    join(fixture, "exports.mjs"),
    'import{TextField as root}from"@liquidify/react";import{TextField as sub}from"@liquidify/react/text-field";if(typeof root!=="function"||typeof sub!=="function")throw new Error("Missing component");console.log(import.meta.resolve("@liquidify/react/text-field/styles.css"));',
  )
  const cssUrl = execFileSync(process.execPath, [join(fixture, "exports.mjs")], { encoding: "utf8" }).trim()
  assert.ok(readFileSync(new URL(cssUrl), "utf8").includes(".lq-text-field"))
  const build = await esbuild({
    stdin: {
      contents:
        'import{TextField}from"@liquidify/react/text-field";import"@liquidify/react/text-field/styles.css";console.log(TextField)',
      resolveDir: fixture,
    },
    bundle: true,
    minify: true,
    outdir: join(fixture, "scoped"),
    write: false,
  })
  const css = build.outputFiles.find((file) => file.path.endsWith(".css"))?.text
  assert.ok(css?.includes(".lq-text-field-shell"))
  assert.ok(css.includes("--lq-color-label-primary-light"))
  for (const unrelated of [".lq-dialog-card", ".lq-sidebar", ".lq-text-editor"])
    assert.ok(!css.includes(unrelated), `Unrelated selector ${unrelated}`)
  results.bundle = build.outputFiles.map((file) => ({
    path: file.path,
    bytes: file.contents.length,
    gzipBytes: gzipSync(file.contents).length,
  }))
})

for (const [name, engine] of Object.entries({ chromium, webkit, firefox })) {
  test(`${name}: SSR geometry matches hydration and packed Vite/Next fields remain interactive`, async () => {
    const browser = await engine.launch()
    const observations = []
    try {
      for (const theme of ["light", "dark"]) {
        const before = await browser.newContext({
          javaScriptEnabled: false,
          colorScheme: theme,
          viewport: { width: 320, height: 900 },
        })
        const after = await browser.newContext({ colorScheme: theme, viewport: { width: 320, height: 900 } })
        const initial = await before.newPage(),
          hydrated = await after.newPage()
        const errors = []
        hydrated.on("pageerror", (error) => errors.push(String(error)))
        for (const mode of ["relative", "fixed", "content"]) {
          const path = mode === "relative" ? "/" : `/${mode}.html`
          await initial.goto(origin + path)
          await hydrated.goto(origin + path)
          await hydrated.waitForFunction(() => window.packedReady)
          for (const label of ["Bounded field", "Bounded editor"]) {
            const geometry = (field) =>
              field.evaluate((el) => ({
                height: el.clientHeight,
                max: getComputedStyle(el).maxHeight,
                value: el.value,
                id: el.id,
              }))
            const server = await geometry(initial.getByRole("textbox", { name: label, exact: true }))
            const client = await geometry(hydrated.getByRole("textbox", { name: label, exact: true }))
            assert.ok(
              Math.abs(server.height - client.height) <= 1,
              `${label}: SSR ${server.height}, hydrated ${client.height}`,
            )
            if (mode === "relative") assert.notEqual(server.max, "none")
            assert.equal(client.value, text)
            assert.equal(server.id, client.id)
            observations.push({ theme, mode, label, server, client })
          }
          if (retained) {
            await initial.screenshot({ path: join(fixture, `${name}-${theme}-${mode}-server.png`), fullPage: true })
            await hydrated.screenshot({ path: join(fixture, `${name}-${theme}-${mode}-hydrated.png`), fullPage: true })
          }
        }
        for (const path of ["/", "/next/"]) {
          await hydrated.goto(origin + path)
          await hydrated.waitForFunction(() => window.packedReady)
          for (const label of ["Uncontrolled", "Controlled"])
            await hydrated.getByRole("textbox", { name: label, exact: true }).fill("edited")
          await hydrated.getByRole("button", { name: "Reset", exact: true }).click()
          await hydrated.waitForFunction(() =>
            [...document.querySelectorAll('input[aria-label="Uncontrolled"],input[aria-label="Controlled"]')].every(
              (el) => el.value === "seed",
            ),
          )
          await hydrated.getByRole("button", { name: "Update bounds", exact: true }).click()
          assert.equal(
            await hydrated
              .getByRole("textbox", { name: "Bounded field", exact: true })
              .evaluate((el) => el.closest(".lq-text-field").style.getPropertyValue("--lq-text-field-rows-max")),
            "5",
          )
          await hydrated.getByRole("button", { name: "Remove bounds", exact: true }).click()
          assert.equal(
            await hydrated
              .getByRole("textbox", { name: "Bounded field", exact: true })
              .evaluate((el) => el.closest(".lq-text-field").style.getPropertyValue("--lq-text-field-rows-max")),
            "",
          )
          await hydrated.getByRole("button", { name: "Single line", exact: true }).click()
          assert.equal(
            await hydrated.getByRole("textbox", { name: "Bounded field", exact: true }).evaluate((el) => el.tagName),
            "INPUT",
          )
          assert.deepEqual(await hydrated.evaluate(() => window.hydrationErrors ?? []), [])
        }
        assert.deepEqual(errors, [])
        await before.close()
        await after.close()
      }
      const scoped = []
      for (const path of ["/scoped.html", "/next/scoped/"]) {
        const context = await browser.newContext({ viewport: { width: 320, height: 900 } })
        const page = await context.newPage()
        const errors = []
        page.on("pageerror", (error) => errors.push(String(error)))
        await page.goto(origin + path)
        const field = page.getByRole("textbox", { name: "Scoped field", exact: true })
        await field.fill("scoped edit")
        assert.equal(await field.inputValue(), "scoped edit")
        const metrics = await field.evaluate((el) => ({
          display: getComputedStyle(el.closest(".lq-text-field")).display,
          radius: getComputedStyle(el.closest(".lq-text-field-shell")).borderRadius,
        }))
        assert.equal(metrics.display, "flex")
        assert.notEqual(metrics.radius, "0px")
        const notes = page.getByRole("textbox", { name: "Scoped notes", exact: true })
        assert.equal(await notes.inputValue(), text)
        assert.notEqual(await notes.evaluate((el) => getComputedStyle(el).maxHeight), "none")
        const sheets = await page.evaluate(() =>
          [...document.styleSheets]
            .flatMap((sheet) => {
              try {
                return [...sheet.cssRules].map((rule) => rule.cssText)
              } catch {
                return []
              }
            })
            .join("\n"),
        )
        assert.ok(sheets.includes(".lq-text-field-shell"))
        assert.ok(!sheets.includes(".lq-text-editor"), "Scoped route loaded aggregate CSS")
        assert.deepEqual(errors, [])
        scoped.push({ path, metrics })
        if (retained)
          await page.screenshot({
            path: join(fixture, `${name}-${path.includes("next") ? "next" : "vite"}-scoped.png`),
            fullPage: true,
          })
        await context.close()
      }
      results[name] = { version: browser.version(), observations, scoped }
    } finally {
      await browser.close()
    }
  })
}
