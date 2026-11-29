// Synthetic fixture test: validates capture mechanics, not Liquidify accessibility.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawn } from 'node:child_process'
const library = process.argv[2]
if (!library) throw new Error('Pass the library directory whose existing Playwright/axe dependencies will be used')
const root = await mkdtemp(join(tmpdir(), 'audit-probe-test-'))
const server = createServer((req, res) => {
  res.setHeader('Content-Type', 'text/html')
  res.end(`<!doctype html><html lang="en"><title>Synthetic capture fixture</title><style>
  :root{color-scheme:light dark}body{background:white;color:#333}button{background:#eee;color:#333;padding:16px}
  @media(prefers-color-scheme:dark){body,button{background:#222;color:#eee}}
  @media(prefers-contrast:more){button{background:white;color:black;border:3px solid black}}
  [data-fixture-contrast="increased"] button{background:#000;color:#fff;border:3px solid #fff}
  </style><main><h1>Synthetic fixture</h1><button>Example</button></main><script>
  // This fixture's own state activates its actual alternative palette.
  if(new URL(location.href).searchParams.get('app')==='1') document.documentElement.dataset.fixtureContrast='increased';
  </script></html>`)
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const url = `http://127.0.0.1:${server.address().port}/`
async function run(name, extra) {
  const output = join(root, name)
  const child = spawn(process.execPath, [fileURLToPath(new URL('./browser_probe.mjs', import.meta.url)), '--library', library, '--url', url, '--selector', 'button', '--output', output, ...extra])
  let stderr = ''
  child.stdout.resume(); child.stderr.on('data', d => { stderr += d })
  const code = await new Promise((resolve, reject) => { child.on('error', reject); child.on('exit', resolve) })
  const { results } = JSON.parse(await readFile(join(output, 'summary.json'), 'utf8'))
  return { code, output, results, stderr }
}
try {
  const complete = await run('complete', ['--app-contrast-url', url + '?app=1', '--app-contrast-active-selector', '[data-fixture-contrast="increased"]'])
  assert.equal(complete.code, 0, complete.stderr + JSON.stringify(complete.results))
  assert.equal(complete.results.length, 16)
  assert.ok(complete.results.every(r => r.status === 'captured'))
  for (const theme of ['light','dark']) {
    const normal = JSON.parse(await readFile(join(complete.output, `normal-${theme}-320.json`), 'utf8'))
    const app = JSON.parse(await readFile(join(complete.output, `app-increased-${theme}-320.json`), 'utf8'))
    const os = JSON.parse(await readFile(join(complete.output, `os-increased-${theme}-320.json`), 'utf8'))
    const forced = JSON.parse(await readFile(join(complete.output, `forced-colors-${theme}-320.json`), 'utf8'))
    assert.notEqual(normal.computed[0].color, app.computed[0].color)
    assert.equal(app.computed[0].background, 'rgb(0, 0, 0)')
    assert.equal(os.media.increasedContrast, true)
    assert.equal(forced.media.forcedColors, true)
    assert.equal(app.focusSteps.length, 6)
    assert.ok(app.computed[0].ancestors.length)
    assert.ok(Array.isArray(app.axe.violations))
  }
  const unavailable = await run('unavailable', [])
  assert.equal(unavailable.code, 1)
  assert.equal(unavailable.results.filter(r=>r.status === 'unavailable' && r.mode === 'app-increased').length, 4)
  assert.equal(unavailable.results.filter(r=>r.status === 'captured').length, 12)
  console.log('Browser probe passed: 16 mode/theme/viewport captures; 4 absent-app cases remain unavailable; 12 other captures continue.')
} finally {
  server.close()
  await rm(root, {recursive:true, force:true})
}
