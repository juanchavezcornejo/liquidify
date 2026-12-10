import ts from "typescript-classic"
import type { NamedTypeReference } from "./types"

/** A property opts into detail for a public type in its own declaration scope. */
export function namedTypeReference(checker: ts.TypeChecker, declarations: readonly ts.Declaration[]): NamedTypeReference | undefined {
  for (const declaration of declarations) {
    const tag = ts.getJSDocTags(declaration).find(item => item.tagName.text === "referenceType")
    if (!tag) continue
    const name = ts.getTextOfJSDocComment(tag.comment)?.trim()
    const found = name && checker.resolveName(name, declaration, ts.SymbolFlags.Type, false)
    if (!found) throw new Error(`Unresolved @referenceType ${name} in ${declaration.getSourceFile().fileName}`)
    const symbol = found.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(found) : found
    const source = symbol.declarations?.find(item => ts.isTypeAliasDeclaration(item) || ts.isInterfaceDeclaration(item))
    if (!source) throw new Error(`Expected a named declaration for ${name}`)
    const type = checker.getDeclaredTypeOfSymbol(symbol)
    // Only component-owned fields belong in the reference. Native forwarding aliases
    // retain their short React element signature instead of enumerating DOM attributes.
    const fields = checker.getPropertiesOfType(type).flatMap(field => {
      const origin = field.declarations?.find(item => ts.isPropertySignature(item) &&
        item.getSourceFile().fileName.replaceAll("\\", "/").includes("/packages/@liquidify/"))
      if (!origin || !ts.isPropertySignature(origin) || !origin.type) return []
      const fieldType = origin.type.getText().replace(/\s+/gu, " ")
      return [{
        name: field.name,
        type: fieldType,
        optional: Boolean(field.flags & ts.SymbolFlags.Optional),
        description: ts.displayPartsToString(field.getDocumentationComment(checker)).replace(/\s+/gu, " ").trim(),
      }]
    })
    const declarationType = ts.isPropertySignature(declaration) ? declaration.type : undefined
    const nullable = declarationType && ts.isUnionTypeNode(declarationType) && declarationType.types.some(item =>
      ts.isLiteralTypeNode(item) && item.literal.kind === ts.SyntaxKind.NullKeyword)
    return {
      name: symbol.name,
      description: ts.displayPartsToString(symbol.getDocumentationComment(checker)).trim(),
      fields,
      ...(!fields.length && ts.isTypeAliasDeclaration(source) ? { definition: source.type.getText().replace(/\s+/gu, " ") } : {}),
      ...(nullable ? { nullable: true } : {}),
    }
  }
  return undefined
}
