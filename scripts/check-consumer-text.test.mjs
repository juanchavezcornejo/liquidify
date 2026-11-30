import assert from "node:assert/strict"
import { mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test from "node:test"
import ts from "typescript-classic"
import { inspectProgram } from "./check-consumer-text.mjs"

async function inspect(source, helper) {
  const dir = await mkdtemp(join(tmpdir(), "liquidify-text-"))
  try {
    const file = join(dir, "component.tsx")
    await writeFile(file, source)
    const files = [file]
    if (helper) {
      const name = join(dir, "helper.ts")
      await writeFile(name, helper)
      files.push(name)
    }
    const program = ts.createProgram(files, {
      jsx: ts.JsxEmit.ReactJSX,
      target: ts.ScriptTarget.ESNext,
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      skipLibCheck: true,
    })
    return inspectProgram(program, files)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}
for (const [name, source, helper] of [
  ["literal accessible name", 'export const X=()=> <button aria-label="Close" />'],
  ["visible punctuation", "export const X=()=> <span>+</span>"],
  ["hidden announcement", 'export const X=()=> <span aria-live="polite">Done</span>'],
  ["destructured fallback", 'export const X=({label="Open"})=> <button aria-label={label}/>'],
  // biome-ignore lint/suspicious/noTemplateCurlyInString: Literal source for the interpolation mutation probe.
  ["interpolated sentence", "export const X=({label})=> <button aria-label={`Show ${label}`}/>"],
  ["local dictionary", 'const labels={close:"Close"}; export const X=()=> <button aria-label={labels.close}/>'],
  [
    "imported helper",
    'import {name} from "./helper"; export const X=()=> <button aria-label={name()}/>',
    'export const name=()=>"Close"',
  ],
  [
    "compiled JSX",
    'declare function jsx(...args:unknown[]):unknown; export const X=()=> jsx("button",{"aria-label":"Close"})',
  ],
  ["DOM attribute", 'export function attach(node:Element){node.setAttribute("aria-label","Close")}'],
  ["DOM text", 'export function attach(node:HTMLElement){node.textContent="Close"}'],
  ["Intl formatting", 'export const format = new Intl.NumberFormat("en-US")'],
])
  test(`rejects ${name}`, async () => assert.ok((await inspect(source, helper)).length > 0))

test("accepts consumer text, technical strings, and developer errors", async () => {
  const issues = await inspect(
    'export const X=({label,children})=> { if(!label) throw new Error("Supply a name"); return <button type="button" className="action" aria-label={label}>{children}<svg aria-hidden="true"><path d="M0 0h1" /></svg></button> }',
  )
  assert.deepEqual(issues, [])
})
