import assert from "node:assert/strict"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { createServer } from "node:http"
import os from "node:os"
import { join, resolve } from "node:path"
import { gzipSync } from "node:zlib"
import { chromium } from "@playwright/test"
import { observeResources } from "./observe.mjs"

const artifacts = resolve(process.argv[2])
const out = resolve(process.argv[3])
// biome-ignore lint/suspicious/noUndeclaredEnvVars: This standalone benchmark reads its documented CLI environment outside Turbo.
const repetitions = Number(process.env.PERF_REPS ?? 12)
// biome-ignore lint/suspicious/noUndeclaredEnvVars: This standalone benchmark reads its documented CLI environment outside Turbo.
const batches = Number(process.env.PERF_BATCHES ?? 2)
const warmup = 2
const scenarios = ["control", "glass", "overlay", "collection"]
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
mkdirSync(out, { recursive: true })
const save = (name, value) => writeFileSync(join(out, `${name}.json`), JSON.stringify(value, null, 2))
const server = createServer((req, res) => {
  const path = /^\/(production|profiling)\.(js|html|css)$/.exec(req.url)
  if (!path) {
    res.writeHead(404).end()
    return
  }
  res.setHeader("content-type", { js: "text/javascript", html: "text/html", css: "text/css" }[path[2]])
  res.end(readFileSync(join(artifacts, "site", req.url.slice(1))))
})
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve))
const url = `http://127.0.0.1:${server.address().port}`
// biome-ignore lint/suspicious/noUndeclaredEnvVars: This standalone benchmark reads its documented CLI environment outside Turbo.
const phase = process.env.PERF_PHASE ?? "all"
const headed = phase === "background"
const browser = await chromium.launch({
  channel: "chromium",
  headless: !headed,
  ignoreDefaultArgs: headed
    ? [
        "--disable-background-timer-throttling",
        "--disable-backgrounding-occluded-windows",
        "--disable-renderer-backgrounding",
      ]
    : undefined,
  args: ["--force-device-scale-factor=1"],
})
const viewport = { width: 1024, height: 768 }
async function setup(kind, scenario, options = {}) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 })
  const page = await context.newPage()
  page.setDefaultTimeout(4500)
  const errors = []
  page.on("pageerror", (e) => {
    errors.push(String(e))
    console.error(e.message)
  })
  const cdp = await context.newCDPSession(page)
  if (options.lowMemory)
    await page.addInitScript(() => Object.defineProperty(navigator, "deviceMemory", { get: () => 1 }))
  if (options.media)
    await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: options.media, value: "reduce" }] })
  if (options.cpu) await cdp.send("Emulation.setCPUThrottlingRate", { rate: options.cpu })
  if (options.resources) await page.addInitScript(observeResources)
  await page.addInitScript(() => {
    window.entries = { longtask: [], event: [], inputDelay: [], commits: [] }
    for (const type of ["longtask", "event"])
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) window.entries[type].push(e.toJSON())
      }).observe({ type, durationThreshold: 16 })
    document.addEventListener(
      "click",
      (e) =>
        window.entries.inputDelay.push({
          at: e.timeStamp,
          delay: performance.now() - e.timeStamp,
          target: e.target.id,
        }),
      true,
    )
    if (location.pathname === "/profiling.html") {
      const stamp = console.timeStamp.bind(console)
      console.timeStamp = (...args) => {
        if (args[0] === "Commit" && Number.isFinite(args[2]))
          window.entries.commits.push({ start: args[1], duration: args[2] - args[1] })
        stamp(...args)
      }
    }
  })
  await page.goto(`${url}/${kind}.html`)
  await page.waitForFunction(() => Boolean(window.bench))
  await cdp.send("Performance.enable")
  return { context, page, cdp, errors, scenario }
}
const metrics = async (cdp) =>
  Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]))
async function cycle({ page, scenario, cdp }) {
  const before = await metrics(cdp)
  const row = await page.evaluate(async (scenario) => {
    const start = performance.now()
    performance.mark("lq-cycle-start")
    bench.mount(scenario)
    const mount = performance.now() - start
    await bench.settle()
    const observed = {
      glassCount: document.querySelectorAll(".cell.lq-glass").length,
      rows: document.querySelectorAll("li").length,
    }
    const updateBegin = performance.now()
    bench.update(scenario, 1)
    const update = performance.now() - updateBegin
    await bench.settle()
    const scroll = scenario === "overlay" ? null : await bench.scroll()
    return { start, mount, update, observed, scroll }
  }, scenario)
  await page.locator("#change").click()
  assert.equal(await page.locator("#change").textContent(), "1")
  if (scenario === "overlay") {
    await page.locator("#open").click()
    await page.getByRole("dialog").waitFor()
    await page.keyboard.press("Escape")
    await page.getByRole("dialog").waitFor({ state: "detached" })
  } else if (scenario === "glass") assert.equal(row.observed.glassCount, 64)
  else if (scenario === "collection") assert.equal(row.observed.rows, 200)
  if (row.scroll) assert.ok(row.scroll.scrollTop > 0)
  const teardown = await page.evaluate(async () => {
    await bench.settle()
    const t = performance.now()
    bench.unmount()
    const unmount = performance.now() - t
    await bench.settle()
    performance.mark("lq-cycle-end")
    return { unmount, end: performance.now() }
  })
  const after = await metrics(cdp)
  return {
    ...row,
    ...teardown,
    layout: after.LayoutCount - before.LayoutCount,
    style: after.RecalcStyleCount - before.RecalcStyleCount,
  }
}
async function trace(cdp) {
  const chunks = []
  cdp.on("Tracing.dataCollected", (e) => chunks.push(...e.value))
  await cdp.send("Tracing.start", { categories: "devtools.timeline,blink.user_timing", transferMode: "ReportEvents" })
  return async (name) => {
    const done = new Promise((resolve) => cdp.once("Tracing.tracingComplete", resolve))
    await cdp.send("Tracing.end")
    await done
    writeFileSync(join(out, `${name}.trace.json.gz`), gzipSync(JSON.stringify({ traceEvents: chunks })))
  }
}
async function measure(kind, scenario, batch) {
  const env = await setup(kind, scenario)
  try {
    for (let i = 0; i < warmup; i++) await cycle(env)
    await env.page.evaluate(() => {
      for (const a of Object.values(entries)) a.length = 0
      bench.profiles.length = 0
    })
    const id = [kind, scenario, batch].join("-")
    const end = await trace(env.cdp)
    const rows = []
    for (let i = 0; i < repetitions; i++) rows.push(await cycle(env))
    await delay(100)
    const recorded = await env.page.evaluate(() => ({ entries, profiles: bench.profiles }))
    await end(id)
    assert.deepEqual(env.errors, [])
    if (kind === "profiling") assert.ok(recorded.profiles.length > 0 && recorded.entries.commits.length > 0)
    save(id, { rows, ...recorded })
    console.log(id, rows.length)
  } finally {
    await env.context.close()
  }
}
async function memory(env) {
  await env.page.evaluate(() => {
    for (const rows of Object.values(entries)) rows.length = 0
    performance.clearMarks()
    performance.clearMeasures()
  })
  await env.cdp.send("HeapProfiler.collectGarbage")
  const heap = await env.cdp.send("Runtime.getHeapUsage")
  const dom = await env.cdp.send("Memory.getDOMCounters")
  const detached = await env.cdp.send("DOM.getDetachedDomNodes")
  return {
    usedBytes: heap.usedSize,
    dom,
    detached: detached.detachedNodes.map((n) => ({ name: n.treeNode.nodeName, retained: n.retainedNodeIds.length })),
    resources: await env.page.evaluate(() => resourceCounts()),
  }
}
async function lifecycle(scenario) {
  const env = await setup("production", scenario, { resources: true })
  try {
    const cold = await memory(env)
    await env.page.evaluate((withPortal) => bench.nativeRoot(withPortal), scenario === "overlay")
    const framework = await memory(env)
    await cycle(env)
    await delay(500)
    const before = await memory(env)
    const rows = []
    for (let i = 0; i < repetitions; i++) {
      await cycle(env)
      await delay(140)
      rows.push(await memory(env))
    }
    await delay(500)
    const after = await memory(env)
    save(`lifecycle-${scenario}`, { cold, framework, before, rows, after })
    assert.deepEqual(env.errors, [])
  } finally {
    await env.context.close()
  }
}
async function preference(name, options) {
  const env = await setup("production", "glass", options)
  try {
    await env.page.evaluate(async () => {
      bench.mount("glass")
      await bench.settle()
    })
    const result = await env.page.evaluate(() => bench.fallback())
    await env.page.locator("#change").click()
    const activation = await env.page.locator("#change").textContent()
    assert.equal(activation, "1")
    assert.equal(result.privateWarp, name === "default")
    save(`preference-${name}`, { result, activation })
  } finally {
    await env.context.close()
  }
}
async function visibility() {
  const env = await setup("production", "glass", { resources: true })
  try {
    await env.page.evaluate(async () => {
      bench.mount("glass")
      await bench.settle()
    })
    const idle = await env.page.evaluate(() => resourceCounts())
    const offscreen = await env.page.evaluate(async () => {
      document.querySelector("#scroll").style.transform = "translateY(150vh)"
      await bench.settle()
      return {
        top: document.querySelector(".cell").getBoundingClientRect().top,
        height: innerHeight,
        resources: resourceCounts(),
      }
    })
    const other = await env.context.newPage()
    await env.page.bringToFront()
    await env.page.evaluate(() => {
      const node = document.querySelector(".cell")
      window.warp = bench.startWarp(node)
      window.readWarp = () =>
        document.querySelector('filter[id^="lq-glass-warp-"] feDisplacementMap')?.getAttribute("scale")
      window.visibilityEvents = []
      document.addEventListener("visibilitychange", () =>
        visibilityEvents.push({ state: document.visibilityState, scale: readWarp(), at: performance.now() }),
      )
    })
    await other.bringToFront()
    await delay(80)
    const background = await env.page.evaluate(() => ({
      state: document.visibilityState,
      scale: readWarp(),
      resources: resourceCounts(),
    }))
    await delay(600)
    const backgroundLater = await env.page.evaluate(() => ({
      state: document.visibilityState,
      scale: readWarp(),
      resources: resourceCounts(),
    }))
    await other.close()
    await env.page.bringToFront()
    const resumed = await env.page.evaluate(async () => {
      document.querySelector("#scroll").style.removeProperty("transform")
      await bench.settle()
      const scale = readWarp()
      warp.stop()
      delete window.warp
      return { state: document.visibilityState, scale, events: visibilityEvents, resources: resourceCounts() }
    })
    await env.page.locator("#change").click()
    const activation = await env.page.locator("#change").textContent()
    save(headed ? "headed-visibility" : "visibility", {
      idle,
      offscreen,
      background,
      backgroundLater,
      resumed,
      activation,
    })
  } finally {
    await env.context.close()
  }
}
try {
  if (phase === "background") {
    await visibility()
  } else if (phase === "lifecycle") {
    for (const scenario of scenarios) await lifecycle(scenario)
  } else {
    const sys = await browser.newBrowserCDPSession()
    const gpu = await sys.send("SystemInfo.getInfo")
    save("environment", {
      browser: browser.version(),
      platform: os.platform(),
      release: os.release(),
      cpu: os.cpus()[0].model,
      cores: os.cpus().length,
      memory: os.totalmem(),
      gpu: gpu.gpu.devices,
      gl: gpu.gpu.auxAttributes?.glRenderer,
      headless: true,
      viewport,
      warmup,
      repetitions,
      batches,
      node: process.version,
      artifacts: JSON.parse(readFileSync(join(artifacts, "artifacts.json"))),
    })
    for (let b = 1; b <= batches; b++) for (const scenario of scenarios) await measure("production", scenario, b)
    for (const scenario of scenarios) await measure("profiling", scenario, 1)
    for (const scenario of scenarios) await lifecycle(scenario)
    for (const [name, opt] of [
      ["default", {}],
      ["motion", { media: "prefers-reduced-motion" }],
      ["transparency", { media: "prefers-reduced-transparency" }],
      ["constrained", { lowMemory: true, cpu: 4 }],
    ])
      await preference(name, opt)
    const env = await setup("production", "glass")
    try {
      await env.page.evaluate(async () => {
        bench.mount("glass")
        await bench.settle()
      })
      for (let i = 0; i < warmup; i++) await env.page.evaluate(() => bench.warpStress())
      const finish = await trace(env.cdp)
      const stress = []
      for (let i = 0; i < repetitions; i++) stress.push(await env.page.evaluate(() => bench.warpStress()))
      await finish("active-warp")
      for (const row of stress) {
        assert.equal(row.peak, 64)
        assert.equal(row.remaining, 0)
      }
      save("active-warp", stress)
    } finally {
      await env.context.close()
    }
    await visibility()
  }
} finally {
  await browser.close()
  server.close()
}
