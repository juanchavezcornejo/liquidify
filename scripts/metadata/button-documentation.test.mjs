import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { test } from "node:test"
import { digest, readDocumentationBundle, verifyDependency } from "./button-documentation.mjs"

test("legacy v1 snapshots and v2 documentation remain readable", async () => {
  const old = { schemaVersion: 1, authored: { locales: { en: { content: "Archived Button documentation" } } } }
  const snapshot = { ...old, fingerprint: digest(JSON.stringify(old)) }
  assert.equal(readDocumentationBundle(snapshot), snapshot)
  const historical = { format: "liquidify-component-template", schemaVersion: 1, page: { slug: "button" } }
  const templateSnapshot = { ...historical, fingerprint: digest(JSON.stringify(historical)) }
  assert.equal(readDocumentationBundle(templateSnapshot), templateSnapshot)
  const current = JSON.parse(
    await readFile("packages/@liquidify/react/dist/documentation/templates/button.json", "utf8"),
  )
  assert.equal(readDocumentationBundle(current).format, "liquidify-component-template")
  const previous = JSON.parse(await readFile("scripts/documentation/fixtures/dialog-documentation-v2.json", "utf8"))
  assert.equal(readDocumentationBundle(previous).schemaVersion, 2)
  assert.throws(() => readDocumentationBundle({ ...snapshot, fingerprint: "invalid" }), /Invalid/)
})
test("dependency metadata must match the shipped version and fingerprint", () => {
  const payload = { package: { name: "@liquidify/tokens", version: "0.0.0" }, artifacts: {} }
  const metadata = { ...payload, fingerprint: digest(JSON.stringify(payload)) }
  verifyDependency(metadata, { version: "0.0.0", fingerprint: metadata.fingerprint }, { version: "0.0.0" })
  assert.throws(
    () => verifyDependency(metadata, { version: "0.0.1", fingerprint: metadata.fingerprint }, { version: "0.0.0" }),
    /Stale dependency/,
  )
})

test("callable metadata keeps permitted merged generic props and excludes wholly forbidden declarations", async () => {
  const [{ register }, { default: ts }] = await Promise.all([import("tsx/esm/api"), import("typescript-classic")])
  const unregister = register()
  let propsForSymbol
  try {
    ;({ propsForSymbol } = await import("./catalog-props.ts"))
  } finally {
    await unregister()
  }
  const path = `${process.cwd()}/packages/@liquidify/react/src/icon.tsx`
  const configPath = `${process.cwd()}/packages/@liquidify/react/tsconfig.json`
  const config = ts.readConfigFile(configPath, ts.sys.readFile)
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, `${process.cwd()}/packages/@liquidify/react`)
  const program = ts.createProgram([path], parsed.options),
    checker = program.getTypeChecker(),
    file = program.getSourceFile(path)
  const symbol = checker.getExportsOfModule(checker.getSymbolAtLocation(file)).find((value) => value.name === "Icon")
  const props = propsForSymbol(checker, symbol, (value) => value)
  const glyph = props.find((value) => value.name === "glyph")
  assert.ok(glyph, "The custom-glyph arm remains part of the exported generic callable")
  assert.match(glyph.type, /ReactElement|ReactNode|string/)
  assert.equal(glyph.required, false)
  assert.ok(!props.some((value) => ["children", "asChild", "material", "perf"].includes(value.name)))
  const sourcePath = "/virtual-catalog-contract.ts",
    source = "export function Forbidden(props: {usable: string; forbidden?: never}) {}"
  const host = ts.createCompilerHost({ noLib: true })
  host.getSourceFile = (file) =>
    file === sourcePath ? ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true) : undefined
  const isolated = ts.createProgram([sourcePath], { noLib: true, strict: true }, host),
    isolatedChecker = isolated.getTypeChecker()
  const isolatedFile = isolated.getSourceFile(sourcePath)
  const forbidden = isolatedChecker.getExportsOfModule(isolatedChecker.getSymbolAtLocation(isolatedFile))[0]
  assert.deepEqual(
    propsForSymbol(isolatedChecker, forbidden, (value) => value).map((value) => value.name),
    ["usable"],
  )
})

test("shipped Icon callable supports wrappers while preserving known-name exclusions", async () => {
  const { checkExampleSource } = await import("../documentation/examples.mjs")
  checkExampleSource(
    process.cwd(),
    `
  import {Icon,type IconProps,type IconName} from '@liquidify/react';
  import {type ComponentProps,createRef} from 'react';
  export function Wrapped(props:IconProps){return <Icon {...props}/>}
  export function Extracted(props:ComponentProps<typeof Icon>){return <Icon {...props}/>}
  export default function Cases({name}:{name:IconName}){
   const registered={name:'volume' as const};
   const custom={name:'local-brand',glyph:<path/>};
   return <><Icon name={name}/><Icon {...registered}/><Icon {...custom}/><Icon glyph={<path/>}/>
    <Icon name='local-brand' glyph={<path/>} ref={createRef<SVGSVGElement>()}/></>;
  }
 `,
  )
  for (const source of [
    `import {Icon} from '@liquidify/react'; export default()=> <Icon name='volume' glyph={<path/>}/>`,
    `import {Icon} from '@liquidify/react'; export default({name}:{name:'volume'|'copy'})=> <Icon name={name} glyph={<path/>}/>`,
    `import {Icon} from '@liquidify/react'; const props={name:'volume' as const,glyph:<path/>}; export default()=> <Icon {...props}/>`,
    `import {Icon} from '@liquidify/react'; export default()=> <Icon name='local-brand'/>`,
  ])
    assert.throws(() => checkExampleSource(process.cwd(), source), /not assignable|missing|never/)
})
