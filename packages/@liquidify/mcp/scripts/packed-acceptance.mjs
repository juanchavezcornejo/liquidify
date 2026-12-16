import { copyCiPack, packDirectory } from "../../../../scripts/ci/ci-packs.mjs"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { execFileSync } from "node:child_process"
import { mkdtemp, readFile, writeFile, mkdir, readdir, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
const root = fileURLToPath(new URL("../../../..", import.meta.url))
const temp = process.env.LIQUIDIFY_ACCEPTANCE_DIR
  ? resolve(process.env.LIQUIDIFY_ACCEPTANCE_DIR)
  : await mkdtemp(join(tmpdir(), "liquidify-mcp-pack-"))
await mkdir(temp, { recursive: true })
assert.deepEqual(await readdir(temp), [], "Use a new empty directory for packed acceptance")
const run = (command, args, cwd, env = {}) => {
  console.log(JSON.stringify({ cwd, command, args }))
  return execFileSync(command, args, {
    cwd,
    stdio: "pipe",
    env: { ...process.env, CI: "true", ...env },
    timeout: 240000,
  })
}
try {
  if (!packDirectory) run("pnpm", ["exec", "turbo", "run", "build", "--filter=@liquidify/mcp..."], root)
  const tarballs = {}
  for (const name of ["tokens", "motion", "glass", "react", "mcp"]) {
    const out = join(temp, "packs", name)
    await mkdir(out, { recursive: true })
    if (packDirectory) copyCiPack(join(root, "packages/@liquidify", name), out)
    else
      run("pnpm", ["pack", "--pack-destination", out], join(root, "packages/@liquidify", name), {
        npm_config_ignore_scripts: "true",
      })
    tarballs[`@liquidify/${name}`] = `file:${join(
      out,
      (await readdir(out)).find((n) => n.endsWith(".tgz")),
    )}`
  }
  const failures = []
  for (const [name, url] of Object.entries(tarballs)) {
    const bytes = await readFile(url.slice(5))
    console.log(name, bytes.length, createHash("sha256").update(bytes).digest("hex"))
  }
  const catalog = JSON.parse(
    execFileSync("tar", ["-xOf", tarballs["@liquidify/mcp"].slice(5), "package/dist/catalog.json"], {
      maxBuffer: 64 * 1024 * 1024,
    }),
  )
  for (const name of Object.keys(tarballs).filter((name) => name !== "@liquidify/mcp")) {
    const metadata = JSON.parse(
      execFileSync("tar", ["-xOf", tarballs[name].slice(5), "package/dist/metadata.json"], {
        maxBuffer: 64 * 1024 * 1024,
      }),
    )
    const bundled = catalog.find((item) => item.package.name === name)
    assert.equal(metadata.package.name, name)
    assert.deepEqual(metadata, bundled, name + " archive and MCP catalog differ")
  }
  const packedFiles = new Map()
  for (const file of [
    "package.json",
    "dist/cli.js",
    "dist/server.js",
    "dist/catalog.js",
    "dist/catalog.json",
    "dist/documentation.json",
    "skills/liquidify-builder/SKILL.md",
    "skills/liquidify-builder/references/composition.md",
  ]) {
    const data = execFileSync("tar", ["-xOf", tarballs["@liquidify/mcp"].slice(5), "package/" + file], {
      maxBuffer: 64 * 1024 * 1024,
    })
    assert.ok(data.length > 0, file)
    packedFiles.set(file, createHash("sha256").update(data).digest("hex"))
  }
  for (const pm of ["npm", "pnpm", "yarn", "bun"]) {
    try {
      const fixture = join(temp, pm)
      await mkdir(fixture, { recursive: true })
      const full = pm === "npm" || pm === "pnpm"
      console.log(
        pm,
        run(pm, ["--version"], fixture).toString().trim(),
        process.version,
        process.platform,
        process.arch,
      )
      await writeFile(
        join(fixture, "package.json"),
        JSON.stringify({
          private: true,
          type: "module",
          pnpm: { overrides: tarballs },
          ...(!full && { resolutions: tarballs }),
          dependencies: {
            "@liquidify/react": tarballs["@liquidify/react"],
            "@liquidify/mcp": tarballs["@liquidify/mcp"],
            ...(pm !== "pnpm" ? tarballs : {}),
            react: "19.2.8",
            "react-dom": "19.2.8",
          },
          devDependencies: {
            "@types/react": "19.2.17",
            "@types/react-dom": "19.1.0",
            typescript: "5.9.3",
            vite: "^6.0.0",
            "@modelcontextprotocol/client": "2.4.0",
          },
        }),
      )
      run(
        pm,
        [
          "install",
          "--ignore-scripts",
          ...(pm === "yarn"
            ? [
                "--non-interactive",
                "--registry",
                "https://registry.npmjs.org",
                "--cache-folder",
                join(temp, "yarn-cache"),
              ]
            : []),
        ],
        fixture,
      )
      for (const [file, expected] of packedFiles) {
        const bytes = await readFile(join(fixture, "node_modules/@liquidify/mcp", file))
        assert.equal(createHash("sha256").update(bytes).digest("hex"), expected, pm + " installed stale " + file)
      }
      const lock = { npm: "package-lock.json", pnpm: "pnpm-lock.yaml", yarn: "yarn.lock", bun: "bun.lock" }[pm]
      const lockHash = createHash("sha256")
        .update(await readFile(join(fixture, lock)))
        .digest("hex")
      console.log(JSON.stringify({ manager: pm, lock, sha256: lockHash }))
      const launch = { npm: ["exec", "--"], pnpm: ["exec"], yarn: ["run"], bun: ["run"] }[pm]
      const help = run(pm, [...launch, "liquidify-mcp", "--help"], fixture, { npm_config_offline: "true" })
      assert.match(help.toString(), /liquidify-mcp --project <directory> \| --bundled/)
      await writeFile(join(fixture, "verify.mjs"), await readFile(new URL("./verify-consumer.mjs", import.meta.url)))
      console.log(run(process.execPath, ["verify.mjs"], fixture).toString())
      if (!full) continue
      const contract = JSON.parse(
        await readFile(join(fixture, "node_modules/@liquidify/react/dist/metadata.json"), "utf8"),
      )
      await mkdir(join(fixture, "examples"), { recursive: true })
      for (const example of contract.examples)
        await writeFile(join(fixture, "examples", `${example.id}.tsx`), example.code)
      await writeFile(
        join(fixture, "tsconfig.json"),
        JSON.stringify({
          compilerOptions: {
            strict: true,
            noEmit: true,
            jsx: "react-jsx",
            module: "NodeNext",
            moduleResolution: "NodeNext",
            target: "ES2022",
            skipLibCheck: true,
          },
          include: ["examples/**/*.tsx"],
        }),
      )
      await writeFile(
        join(fixture, "examples/negative-contracts.tsx"),
        `import { Button } from '@liquidify/react/button';
import { TextField } from '@liquidify/react/text-field';
// @ts-expect-error an unsupported variant must remain rejected
const invalidButton = <Button aria-label="Invalid variant" variant="invented" />;
// @ts-expect-error secure input is forbidden in the multiline branch
const invalidField = <TextField multiline secure />;
const validField = <TextField multiline />;
`,
      )
      run(process.execPath, [join(fixture, "node_modules/typescript/bin/tsc"), "-p", "tsconfig.json"], fixture)
      console.log(
        `${pm}: packed executable, exports, both CLI modes, SDK tools and ${contract.examples.length} compiled examples passed`,
      )
      const browser = run(
        process.execPath,
        [join(root, "packages/@liquidify/mcp/scripts/browser-acceptance.mjs"), fixture],
        root,
      )
      console.log(browser.toString())
      await writeFile(
        join(fixture, "vite.config.mjs"),
        `export default {plugins:[{name:'reject-mcp-in-browser',moduleParsed(info){if(/@modelcontextprotocol|@liquidify[\\/]mcp/.test(info.id))throw new Error('MCP module in browser bundle: '+info.id)}}]}`,
      )
      run(process.execPath, [join(fixture, "node_modules/vite/bin/vite.js"), "build"], fixture)
      console.log(`${pm}: browser production bundle excludes MCP transport and tooling`)
    } catch (error) {
      failures.push(pm)
      console.error(`${pm} acceptance failed`)
      console.error(error.stdout?.toString() ?? "")
      console.error(error.stderr?.toString() ?? error.message)
    }
  }
  if (failures.length) throw new Error(`Packed acceptance failed: ${failures.join(", ")}`)
} catch (error) {
  console.error(error.stdout?.toString() ?? "")
  console.error(error.stderr?.toString() ?? "")
  throw error
} finally {
  if (!process.env.LIQUIDIFY_ACCEPTANCE_DIR) await rm(temp, { recursive: true, force: true })
}
