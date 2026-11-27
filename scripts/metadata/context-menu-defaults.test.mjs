import assert from "node:assert/strict"
import { test } from "node:test"
import { register } from "tsx/esm/api"
import ts from "typescript-classic"

test("ContextMenu metadata uses the concrete frosted material default", async () => {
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
  const material = propsForSymbol(checker, symbol, (value) => value).find((value) => value.name === "material")
  assert.match(material.defaultValue, /frosted/)
  assert.match(material.description, /frosted/)
  assert.doesNotMatch(material.description, /inherits the enclosing/)
})
