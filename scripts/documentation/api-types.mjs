import ts from "typescript-classic"

/** Parse the whole type; separators inside generics, functions and literals are not unions. */
export function parseType(text) {
  const file = ts.createSourceFile(
    "api-type.ts",
    `type DocumentationType = ${text};`,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  )
  if (file.parseDiagnostics.length || file.statements.length !== 1 || !ts.isTypeAliasDeclaration(file.statements[0]))
    throw new Error(`Malformed API type: ${text}`)
  return file.statements[0].type
}
const unwrap = (node) => (ts.isParenthesizedTypeNode(node) ? unwrap(node.type) : node)
export function alternatives(node) {
  node = unwrap(node)
  return ts.isUnionTypeNode(node) ? node.types.flatMap(alternatives) : [node]
}
/** Callable aliases are classified by the compiler at the original declaration location. */
export function callableReferences(text, checker, location) {
  return alternatives(parseType(text))
    .filter(ts.isTypeReferenceNode)
    .flatMap((node) => {
      const names = node.typeName.getText().split(".")
      let symbol = checker.resolveName(names.shift(), location, ts.SymbolFlags.Type | ts.SymbolFlags.Namespace, false)
      while (symbol && names.length) {
        if (symbol.flags & ts.SymbolFlags.Alias) symbol = checker.getAliasedSymbol(symbol)
        const name = names.shift()
        symbol = checker.getExportsOfModule(symbol).find((s) => s.name === name)
      }
      if (!symbol) return []
      if (symbol.flags & ts.SymbolFlags.Alias) symbol = checker.getAliasedSymbol(symbol)
      const type = checker.getDeclaredTypeOfSymbol(symbol)
      return checker.getSignaturesOfType(type, ts.SignatureKind.Call).length ? [node.getText()] : []
    })
}
export function displayTypes(text, { optional = false, callables = [] } = {}) {
  const values = alternatives(parseType(text)).flatMap((node) => {
    if (optional && node.kind === ts.SyntaxKind.UndefinedKeyword) return []
    if (ts.isFunctionTypeNode(node) || callables.includes(node.getText())) return ["function"]
    // A literal call-signature object is callable too; objects with data members retain their shape.
    if (ts.isTypeLiteralNode(node) && node.members.length && node.members.every(ts.isCallSignatureDeclaration))
      return ["function"]
    // Readonly collection modifiers describe assignability, not the value shown in the table.
    // Only unwrap this top-level operator; preserve nested members and literal text.
    if (ts.isTypeOperatorNode(node) && node.operator === ts.SyntaxKind.ReadonlyKeyword) {
      const value = unwrap(node.type)
      if (ts.isArrayTypeNode(value) || ts.isTupleTypeNode(value)) return [value.getText()]
    }
    return [node.getText()]
  })
  const both = values.includes("true") && values.includes("false")
  const hasBoolean = both || values.includes("boolean")
  const result = [
    ...new Set(values.map((value) => (hasBoolean && ["true", "false"].includes(value) ? "boolean" : value))),
  ]
  if (!result.length) throw new Error(`API type has no display values: ${text}`)
  return result
}
// TypeScript may enumerate literal unions in the order it encountered their members elsewhere.
const preferredOptionOrder = new Map([
  ["aria-invalid", ["boolean", '"false"', '"true"', '"grammar"', '"spelling"']],
  ["headingAs", ['"h1"', '"h2"', '"h3"', '"h4"', '"h5"', '"h6"']],
])

export function propDisplayTypes(prop, evidence = {}) {
  if (prop.typeReference)
    return prop.typeReference.nullable ? [prop.typeReference.name, "null"] : [prop.typeReference.name]
  const values = displayTypes(prop.type, { optional: !prop.required, callables: evidence[prop.name] ?? [] })
  const preferred = preferredOptionOrder.get(prop.name)
  if (!preferred) return values
  return [
    ...preferred.filter((value) => values.includes(value)),
    ...values.filter((value) => !preferred.includes(value)),
  ]
}
