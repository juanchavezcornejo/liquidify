// Mutation-Probe: stamp a public facade use-client or duplicate a client leaf; RSC composition and cross-entry selection fail.
import assert from "node:assert/strict"
import { execFileSync, spawn } from "node:child_process"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { createServer } from "node:net"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { test } from "node:test"
import { fileURLToPath } from "node:url"
import { chromium, webkit } from "@playwright/test"

const repository = resolve(dirname(fileURLToPath(import.meta.url)), "../..")
// biome-ignore lint/suspicious/noUndeclaredEnvVars: optional caller-owned evidence directory, outside Turbo tasks.
const retained = process.env.LIQUIDIFY_FAMILIES_FIXTURE
const fixture = retained ? resolve(retained) : mkdtempSync(join(tmpdir(), "liquidify-families-packed-"))
const put = (name, contents) => {
  mkdirSync(dirname(join(fixture, name)), { recursive: true })
  writeFileSync(join(fixture, name), contents)
}
const command = (args, cwd = fixture) => {
  try {
    return execFileSync("pnpm", args, {
      cwd,
      encoding: "utf8",
      maxBuffer: 32 * 1024 * 1024,
      env: { ...process.env, npm_config_ignore_scripts: "true" },
    })
  } catch (error) {
    process.stderr.write(error.stdout ?? "")
    process.stderr.write(error.stderr ?? "")
    throw error
  }
}

test("packed compound families support real Next.js Server JSX, hydration and shared client contexts", {
  timeout: 240000,
}, async () => {
  mkdirSync(join(fixture, "vendor"), { recursive: true })
  const dependencies = { next: "16.2.10", react: "19.2.6", "react-dom": "19.2.6" },
    overrides = {}
  for (const name of ["tokens", "motion", "glass", "react"]) {
    const directory = join(repository, "packages/@liquidify", name)
    command(["pack", "--pack-destination", join(fixture, "vendor")], directory)
    const version = JSON.parse(readFileSync(join(directory, "package.json"), "utf8")).version
    const tarball = `file:./vendor/liquidify-${name}-${version}.tgz`
    dependencies[`@liquidify/${name}`] = tarball
    overrides[`@liquidify/${name}`] = tarball
  }
  put(
    "package.json",
    JSON.stringify(
      {
        name: "liquidify-families-packed",
        private: true,
        type: "module",
        dependencies,
        devDependencies: {
          typescript: "5.9.3",
          "@types/node": "22.20.0",
          "@types/react": "19.2.15",
          "@types/react-dom": "19.2.3",
        },
        pnpm: { overrides },
      },
      null,
      2,
    ),
  )
  put("next.config.mjs", "export default {experimental:{cpus:2}}\n")
  put(
    "app/layout.tsx",
    'export default function Layout({children}:{children:React.ReactNode}) {return <html lang="en"><body>{children}</body></html>}\n',
  )
  put(
    "app/fixture.css",
    "main{display:grid;gap:2rem}.bar-case{position:relative;min-block-size:20rem}.client-case{block-size:16rem}\n",
  )
  put(
    "app/page.tsx",
    `import {AppBar, Form, List, Section, SegmentedControl, Sidebar, Tabs} from "@liquidify/react"
import {Sidebar as SubpathSidebar} from "@liquidify/react/sidebar"
import {Form as SubpathForm} from "@liquidify/react/form"
import {GlassEffectContainer} from "@liquidify/motion/react"
import "@liquidify/react/styles.css"
import "@liquidify/motion/morph.css"
import "./fixture.css"
import ClientFamilies from "./client"
export default function Page() { return <main>
  <Sidebar aria-label="Server sidebar" defaultValue="home"><SubpathSidebar.Header>Server header</SubpathSidebar.Header><Sidebar.Section label="Server section"><SubpathSidebar.Group aria-label="Server group" label="Server group" defaultExpanded><SubpathSidebar.Item aria-label="Server home" value="home">Server home</SubpathSidebar.Item></SubpathSidebar.Group></Sidebar.Section><Sidebar.Footer>Server footer</Sidebar.Footer></Sidebar>
  <Form><SubpathForm.Header>Server form header</SubpathForm.Header><SubpathForm.Body><p>Server form row</p></SubpathForm.Body><Form.Footer>Server form footer</Form.Footer><Section title="Shared section"><p>Section row</p></Section></Form>
  <List><List.Section header="Server list"><List.Item label="Server list row"/></List.Section></List>
  <Tabs aria-label="Server tabs"><Tabs.Item value="one" label="First tab" icon={<span>1</span>}>First panel</Tabs.Item><Tabs.Item value="two" label="Second tab" icon={<span>2</span>}>Second panel</Tabs.Item></Tabs>
  <SegmentedControl aria-label="Server segments"><SegmentedControl.Item value="one">First segment</SegmentedControl.Item><SegmentedControl.Item value="two">Second segment</SegmentedControl.Item></SegmentedControl>
  <section className="bar-case"><AppBar placement="top" slots={{start:<AppBar.MinimizableRegion mode="independent" expandLabel="Expand tools" items={[{id:"tool",content:<button type="button">Region tool</button>}]}/>,end:<AppBar.ExpandableRegion label="More tools" actionLabels={{expand:"Expand more tools",close:"Close more tools"}} items={[{id:"more",content:<button type="button">Extra tool</button>}]}/>}}/></section>
  <GlassEffectContainer><GlassEffectContainer.Item morphId="one"><button type="button">Motion surface</button></GlassEffectContainer.Item></GlassEffectContainer>
  <section className="client-case"><ClientFamilies/></section>
</main> }
`,
  )
  put(
    "app/client.tsx",
    `"use client"
import {useEffect, useRef, useState} from "react"
import {Sidebar} from "@liquidify/react"
import {Sidebar as SubpathSidebar} from "@liquidify/react/sidebar"
export default function ClientFamilies() {
 const [value,setValue]=useState("alpha"),[ready,setReady]=useState(false),ref=useRef<HTMLButtonElement>(null)
 useEffect(()=>setReady(ref.current?.tagName==="BUTTON"),[])
 return <><SubpathSidebar aria-label="Client sidebar" value={value} onChange={setValue}><Sidebar.Item ref={ref} aria-label="Alpha" value="alpha">Alpha</Sidebar.Item><Sidebar.Item aria-label="Beta" value="beta">Beta</Sidebar.Item></SubpathSidebar><output data-testid="selection">{value}</output><output data-testid="ref">{ready?"Ref connected":"Waiting"}</output></>
}
`,
  )
  put(
    "contracts.tsx",
    `import {createRef} from "react"
import {AppBar,Form,List,Sidebar,type AppBarMinimizableRegionProps,type AppBarExpandableRegionProps,type AppBarExpandableRegionActions,type FormFooterProps} from "@liquidify/react"
import {GlassEffectContainer,type GlassEffectContainerProps,type GlassEffectContainerItemProps} from "@liquidify/motion/react"
// @ts-expect-error owned child value exports were removed
import {SidebarItem} from "@liquidify/react"
// @ts-expect-error standalone region exports were removed
import {MinimizableBarRegion,ExpandableBarRegion} from "@liquidify/react"
// @ts-expect-error renamed region types have no compatibility aliases
import type {MinimizableBarRegionProps,ExpandableBarRegionProps,ExpandableBarRegionActions} from "@liquidify/react"
// @ts-expect-error standalone region subpaths were removed
import {MinimizableBarRegion as RemovedSubpath} from "@liquidify/react/minimizable-bar-region"
// @ts-expect-error old motion names were removed
import {GlassMorphGroup,GlassMorphItem} from "@liquidify/motion/react"
// @ts-expect-error renamed motion types have no compatibility aliases
import type {GlassMorphGroupProps,GlassMorphItemProps} from "@liquidify/motion/react"
export type PublicTypes=[AppBarMinimizableRegionProps,AppBarExpandableRegionProps,AppBarExpandableRegionActions,FormFooterProps,GlassEffectContainerProps,GlassEffectContainerItemProps]
const anchor=<List.Item label="Link" href="/" ref={createRef<HTMLAnchorElement>()}/>
const selected=<Sidebar.Item aria-label="Selected" value="selected" ref={createRef<HTMLButtonElement>()}>Selected</Sidebar.Item>
// @ts-expect-error preserve concrete child refs
const wrongRef=<Sidebar.Item aria-label="Wrong" value="wrong" ref={createRef<HTMLDivElement>()}>Wrong</Sidebar.Item>
// @ts-expect-error preserve mutually exclusive List.Item forms
const wrongItem=<List.Item label="Wrong" value="wrong" href="/"/>
// @ts-expect-error the family transport is private
const privateTransport=<Form __lqChildren={[]}>Content</Form>
`,
  )
  command(["install", "--ignore-workspace", "--ignore-scripts", "--no-frozen-lockfile"])
  const manifest = JSON.parse(readFileSync(join(fixture, "node_modules/@liquidify/react/package.json"), "utf8"))
  assert.equal(manifest.exports["./minimizable-bar-region"], undefined)
  assert.equal(manifest.exports["./expandable-bar-region"], undefined)
  put(
    "build.log",
    execFileSync(process.execPath, [join(fixture, "node_modules/next/dist/bin/next"), "build", "--webpack"], {
      cwd: fixture,
      encoding: "utf8",
      maxBuffer: 32 * 1024 * 1024,
    }),
  )
  const socket = createServer()
  await new Promise((resolve) => socket.listen(0, "127.0.0.1", resolve))
  const port = socket.address().port
  await new Promise((resolve) => socket.close(resolve))
  const server = spawn(
    process.execPath,
    [join(fixture, "node_modules/next/dist/bin/next"), "start", "--hostname", "127.0.0.1", "--port", String(port)],
    { cwd: fixture, stdio: ["ignore", "pipe", "pipe"] },
  )
  let log = ""
  server.stdout.on("data", (chunk) => (log += chunk))
  server.stderr.on("data", (chunk) => (log += chunk))
  const origin = `http://127.0.0.1:${port}`
  try {
    let response
    for (let attempt = 0; attempt < 100; attempt++) {
      try {
        response = await fetch(origin)
        if (response.status === 200) break
      } catch {}
      await new Promise((resolve) => setTimeout(resolve, 250))
    }
    assert.equal(response?.status, 200, log)
    const html = await response.text()
    put("server.html", html)
    for (const text of [
      "Server home",
      "Server form row",
      "Server list row",
      "First segment",
      "First panel",
      "Region tool",
      "Motion surface",
    ])
      assert.ok(html.includes(text), `Server prerender omitted ${text}`)
    for (const [name, engine] of [
      ["chromium", chromium],
      ["webkit", webkit],
    ]) {
      const browser = await engine.launch()
      try {
        for (const reducedMotion of ["no-preference", "reduce"]) {
          const page = await browser.newPage({ viewport: { width: 1024, height: 1000 }, reducedMotion })
          const errors = []
          page.on("pageerror", (error) => errors.push(error.message))
          await page.goto(origin)
          await page.getByTestId("ref").filter({ hasText: "Ref connected" }).waitFor()
          const group = page.getByRole("button", { name: "Server group", exact: true })
          await group.click()
          assert.equal(await group.getAttribute("aria-expanded"), "false")
          assert.equal(await page.getByRole("button", { name: "Server home", exact: true }).count(), 0)
          await group.click()
          await page.getByRole("button", { name: "Server home", exact: true }).waitFor({ state: "visible" })
          const body = page.locator(".lq-form-body").filter({ hasText: "Server form row" })
          assert.equal(
            await body.getAttribute("aria-labelledby"),
            await page.locator(".lq-form-header").filter({ hasText: "Server form header" }).getAttribute("id"),
          )
          assert.equal(
            await body.getAttribute("aria-describedby"),
            await page.locator(".lq-form-footer").filter({ hasText: "Server form footer" }).getAttribute("id"),
          )
          await page.getByRole("button", { name: "Beta", exact: true }).click()
          assert.equal(await page.getByTestId("selection").textContent(), "beta")
          assert.equal(
            await page.getByRole("button", { name: "Beta", exact: true }).getAttribute("aria-current"),
            "true",
          )
          await page.getByText("Second segment", { exact: true }).click()
          assert.equal(
            await page.getByRole("radio", { name: "Second segment", exact: true }).getAttribute("aria-checked"),
            "true",
          )
          await page.getByRole("tab", { name: "Second tab", exact: true }).click()
          await page.getByRole("tabpanel").filter({ hasText: "Second panel" }).waitFor()
          await page.getByRole("button", { name: "Expand more tools", exact: true }).click()
          await page.getByRole("button", { name: "Extra tool", exact: true }).waitFor({ state: "visible" })
          assert.deepEqual(errors, [], `${name}/${reducedMotion}`)
          await page.screenshot({ path: join(fixture, `${name}-${reducedMotion}.png`), fullPage: true })
          await page.close()
        }
      } finally {
        await browser.close()
      }
    }
  } finally {
    server.kill("SIGTERM")
    put("server.log", log)
    if (!retained) rmSync(fixture, { recursive: true, force: true })
  }
})
