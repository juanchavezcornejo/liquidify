import assert from "node:assert/strict"
import { test } from "node:test"
import { register } from "tsx/esm/api"
import ts from "typescript-classic"

test("ContextMenu documents the provider and fallback for each glass setting", async () => {
  const unregister = register()
  const { propsForSymbol } = await import("./catalog-props.mts")
  unregister()
  const root = `${process.cwd()}/packages/@liquidify/react`
  const config = ts.readConfigFile(`${root}/tsconfig.json`, ts.sys.readFile)
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, root)
  const path = `${root}/src/components/context-menu/context-menu.tsx`
  const program = ts.createProgram([path], parsed.options),
    checker = program.getTypeChecker()
  const file = program.getSourceFile(path)
  const symbol = checker
    .getExportsOfModule(checker.getSymbolAtLocation(file))
    .find((value) => value.name === "ContextMenu")
  const props = propsForSymbol(checker, symbol, (value) => value)
  const material = props.find((prop) => prop.name === "material")
  const perf = props.find((prop) => prop.name === "perf")
  assert.equal(material.defaultValue, '`<Material default>` → "regular"')
  assert.match(material.description, /inherit the enclosing Material provider/u)
  assert.equal(perf.defaultValue, '`<Backdrop default>` → "low"')
  assert.match(perf.description, /Backdrop type="high".*other backdrop types use the low budget/u)
})
