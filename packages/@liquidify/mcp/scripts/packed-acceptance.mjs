import { copyCiPack, packDirectory } from "../../../../scripts/ci/ci-packs.mjs"
import { execFileSync } from "node:child_process"
import { mkdtemp, readFile, writeFile, mkdir, readdir, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
const root = fileURLToPath(new URL("../../../..", import.meta.url))
const temp = process.env.LIQUIDIFY_ACCEPTANCE_DIR ?? (await mkdtemp(join(tmpdir(), "liquidify-mcp-pack-")))
await mkdir(temp, { recursive: true })
const run = (command, args, cwd, env = {}) =>
  execFileSync(command, args, { cwd, stdio: "pipe", env: { ...process.env, CI: "true", ...env }, timeout: 240000 })
try {
  if (!packDirectory) run("pnpm", ["exec", "turbo", "run", "build", "--filter=@liquidify/mcp..."], root)
  const tarballs = {}
  for (const name of ["tokens", "motion", "glass", "react", "mcp"]) {
    const out = join(temp, "packs", name)
    await mkdir(out, { recursive: true })
    if (packDirectory) copyCiPack(join(root, "packages/@liquidify", name), out)
    else run("pnpm", ["pack", "--pack-destination", out], join(root, "packages/@liquidify", name), { npm_config_ignore_scripts: "true" })
    tarballs[`@liquidify/${name}`] = `file:${join(
      out,
      (await readdir(out)).find((n) => n.endsWith(".tgz")),
    )}`
  }
  const failures = []
  for (const pm of ["npm", "pnpm"]) {
    try {
      const fixture = join(temp, pm)
      await mkdir(fixture, { recursive: true })
      await writeFile(
        join(fixture, "package.json"),
        JSON.stringify({
          private: true,
          type: "module",
          pnpm: { overrides: tarballs },
          dependencies: { "@liquidify/react": tarballs["@liquidify/react"], "@liquidify/mcp": tarballs["@liquidify/mcp"], ...(pm === "npm" ? tarballs : {}), react: "19.2.8", "react-dom": "19.2.8" },
          devDependencies: {
            "@types/react": "19.2.17",
            "@types/react-dom": "19.1.0",
            typescript: "5.9.3",
            vite: "^6.0.0",
            "@modelcontextprotocol/client": "2.4.0",
          },
        }),
      )
      run(pm, ["install", "--ignore-scripts"], fixture)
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
      await writeFile(join(fixture, "examples/negative-contracts.tsx"), `import { Button } from '@liquidify/react/button';
import { TextField } from '@liquidify/react/text-field';
// @ts-expect-error an unsupported variant must remain rejected
const invalidButton = <Button aria-label="Invalid variant" variant="invented" />;
// @ts-expect-error secure input is forbidden in the multiline branch
const invalidField = <TextField multiline secure />;
const validField = <TextField multiline />;
`)
      run(process.execPath, [join(fixture, "node_modules/typescript/bin/tsc"), "-p", "tsconfig.json"], fixture)
      await writeFile(
        join(fixture, "verify.mjs"),
        `import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { loadCatalog } from '@liquidify/mcp/server';
const catalog=await loadCatalog({project:process.cwd()});assert.equal(catalog.length,4);
for(const args of [['--bundled'],['--project',process.cwd()]]) {
 const client=new Client({name:'packed-consumer',version:'1'});
 try {await client.connect(new StdioClientTransport({command:process.execPath,args:['node_modules/@liquidify/mcp/dist/cli.js',...args],stderr:'pipe'}));assert.equal((await client.listTools()).tools.length,7);assert.equal((await client.callTool({name:'get_component',arguments:{slug:'button'}})).isError,undefined);}finally{await client.close();}
}
`,
      )
      run(process.execPath, ["verify.mjs"], fixture)
      run(join(fixture, "node_modules/.bin/liquidify-mcp"), ["--help"], fixture)
      console.log(
        `${pm}: packed executable, exports, both CLI modes, SDK tools and ${contract.examples.length} compiled examples passed`,
      )
      const browser = run(
        process.execPath,
        [join(root, "packages/@liquidify/mcp/scripts/browser-acceptance.mjs"), fixture],
        root,
      )
      console.log(browser.toString())
      await writeFile(join(fixture, "vite.config.mjs"), `export default {plugins:[{name:'reject-mcp-in-browser',moduleParsed(info){if(/@modelcontextprotocol|@liquidify[\\/]mcp/.test(info.id))throw new Error('MCP module in browser bundle: '+info.id)}}]}`)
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
