import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { createServer } from "node:http"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { chromium, firefox, webkit } from "@playwright/test"

const [candidate, evidence] = process.argv.slice(2).map((p) => resolve(p))
const read = (p) => readFileSync(p, "utf8")
const example = (file) => read(file).split("```tsx\n")[1].split("```")[0]
const app = example("README.md")
const buttonApp = example("packages/@liquidify/react/README.md")
const hashes = read(join(candidate, "SHA256SUMS"))
mkdirSync(evidence, { recursive: true })
writeFileSync(join(evidence, "SHA256SUMS"), hashes)
writeFileSync(join(evidence, "App.tsx"), app)
const packs = {}
for (const n of ["tokens", "motion", "glass", "react", "mcp"]) {
  const file = "packs/liquidify-" + n + "-0.1.0.tgz"
  const bytes = readFileSync(join(candidate, file))
  assert(hashes.split("\n").includes(createHash("sha256").update(bytes).digest("hex") + "  " + file), file)
  packs[n] = bytes
}
console.log(process.version)
for (const manager of ["npm", "pnpm"])
  for (const framework of ["vite", "next"]) {
    const id = manager + "-" + framework
    if (process.argv[4] && process.argv[4] !== id) continue
    const dir = mkdtempSync(join(tmpdir(), "liquidify-" + id + "-"))
    const run = (cmd, ...args) => {
      console.log(id, cmd, ...args)
      execFileSync(cmd, args, { cwd: dir, stdio: "inherit", timeout: 240000 })
    }
    try {
      cpSync("fixtures/consumer/" + framework + "-template", dir, {
        recursive: true,
      })
      mkdirSync(join(dir, "vendor"))
      const file = join(dir, "package.json")
      const pkg = JSON.parse(read(file))
      for (const [n, bytes] of Object.entries(packs)) {
        const name = "liquidify-" + n + ".tgz"
        writeFileSync(join(dir, "vendor", name), bytes)
        pkg.dependencies["@liquidify/" + n] = "file:./vendor/" + name
      }
      const latest = manager === "pnpm"
      Object.assign(pkg.devDependencies, {
        "@types/react": "^19",
        "@types/react-dom": "^19",
      })
      pkg.dependencies.react = pkg.dependencies["react-dom"] = latest ? "^19.2.0" : "19.0.0"
      if (latest) pkg.dependencies.shiki = "^4.3.1"
      writeFileSync(file, JSON.stringify(pkg, null, 2))
      const vite = framework === "vite"
      const folder = join(dir, vite ? "src" : "app")
      writeFileSync(join(folder, "Starter.tsx"), app)
      writeFileSync(join(folder, "ButtonApp.tsx"), buttonApp)
      writeFileSync(
        join(folder, vite ? "App.tsx" : "page.tsx"),
        `
import Starter from "./Starter"
import ButtonApp from "./ButtonApp"
import { Icon } from "@liquidify/react/icon"
import { Button } from "@liquidify/react/button"
export ${vite ? "" : "default "}function App(){
 return <main><Starter/><ButtonApp/><Button aria-label="Bookmark"><Icon name="bookmark"/></Button></main>
}
`,
      )
      if (vite)
        writeFileSync(
          join(dir, "tsconfig.json"),
          JSON.stringify({
            compilerOptions: {
              target: "ES2022",
              module: "ESNext",
              moduleResolution: "Bundler",
              strict: true,
              jsx: "react-jsx",
              skipLibCheck: true,
            },
            include: ["src"],
          }),
        )
      run(manager, "--version")
      run(manager, "install", ...(latest ? ["--no-frozen-lockfile"] : ["--no-audit", "--no-fund"]))
      run(
        "node",
        "--input-type=module",
        "-e",
        `
 import {createRequire} from "node:module"
 import assert from "node:assert/strict"
 const req=createRequire(import.meta.url)
 for(const pkg of ["react","react-dom","typescript","${framework}","@liquidify/react","@liquidify/mcp"])console.log(pkg,req("./node_modules/"+pkg+"/package.json").version)
 for(const n of ["@liquidify/react","@liquidify/glass","react-dom"])assert.equal(createRequire(import.meta.resolve(n)).resolve("react"),req.resolve("react"))
 ${latest ? 'const {highlightCode}=await import("@liquidify/react/highlighting/shiki"); assert(highlightCode("const a = 1","ts").length)' : 'assert.throws(()=>createRequire(import.meta.resolve("@liquidify/react")).resolve("shiki/core"),{code:"MODULE_NOT_FOUND"})'}
 `,
      )
      run("./node_modules/.bin/liquidify-mcp", "--help")
      run("./node_modules/.bin/tsc", "--noEmit")
      run(manager, "run", "build")
      const output = join(dir, vite ? "dist" : "out")
      if (!vite) assert.match(read(join(output, "index.html")), />Save</)
      const server = createServer((req, res) => {
        const path = new URL(req.url, "http://localhost").pathname
        const ext = path.split(".").at(-1)
        res.setHeader(
          "Content-Type",
          { js: "text/javascript", css: "text/css", svg: "image/svg+xml" }[ext] ?? "text/html",
        )
        try {
          res.end(readFileSync(join(output, path === "/" ? "index.html" : path)))
        } catch {
          res.writeHead(404).end()
        }
      })
      await new Promise((done) => server.listen(0, "127.0.0.1", done))
      try {
        for (const engine of [chromium, firefox, webkit]) {
          const browser = await engine.launch()
          try {
            const page = await browser.newPage()
            const errors = []
            page.on("pageerror", (e) => errors.push(e.message))
            page.on("console", (m) => {
              if (["warning", "error"].includes(m.type()) && !m.text().includes("favicon")) errors.push(m.text())
            })
            await page.goto("http://127.0.0.1:" + server.address().port, {
              waitUntil: "networkidle",
            })
            const button = page.getByRole("button", {
              name: "Save",
              exact: true,
            })
            await button.waitFor({ timeout: 8000 })
            assert(await button.evaluate((el) => getComputedStyle(el).getPropertyValue("--lq-space-16").length > 0))
            await page.getByRole("button", { name: "Bookmark" }).locator("svg").first().waitFor({ timeout: 5000 })
            const slider = page.getByRole("slider", { name: "Exposure" })
            await slider.focus()
            assert.equal(await slider.getAttribute("aria-valuetext"), "68%")
            await page.keyboard.press("ArrowRight")
            await page.getByText("Exposure · 69%", { exact: true }).waitFor({ timeout: 5000 })
            assert.equal(await slider.getAttribute("aria-valuetext"), "69%")
            await button.focus()
            await page.keyboard.press("Enter")
            await page.getByRole("button", { name: "Saved" }).waitFor({ timeout: 5000 })
            await page.screenshot({
              path: join(evidence, id + "-" + engine.name() + ".png"),
            })
            assert.deepEqual(errors, [])
            console.log("PASS", id, engine.name(), browser.version())
          } finally {
            await browser.close()
          }
        }
      } finally {
        server.close()
      }
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  }
