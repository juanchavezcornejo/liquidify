import ts from "typescript-classic"
import { callableReferences } from "../documentation/api-types.mjs"
import { namedTypeReference } from "./named-type-reference.mjs"
import type { CatalogProp, CatalogPropBranch, NamedTypeReference } from "./types"

const typeFlags = ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope

/** The checker resolves inherited/intersected members in each concrete union arm. */
export function propsForSymbol(
  checker: ts.TypeChecker,
  symbol: ts.Symbol | undefined,
  repositoryPath: (path: string) => string,
  callableEvidence?: Record<string, string[]>,
): CatalogProp[] {
  if (!symbol) return []
  const target = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol
  const declaration = target.declarations?.[0]
  if (!declaration) return []
  // The exported callable is authoritative: named Props aliases may cover
  // only one polymorphic branch (ButtonProps is the native arm).
  const callable = checker.getTypeOfSymbolAtLocation(target, declaration)
  const signatures = checker.getSignaturesOfType(callable, ts.SignatureKind.Call)
  const types = signatures.flatMap(signature => {
    const parameter = signature.parameters[0]
    return parameter ? [checker.getTypeOfSymbolAtLocation(parameter, declaration)] : []
  })
  const resolvedTypes = types.length ? types : [checker.getDeclaredTypeOfSymbol(target)]
  const arms = resolvedTypes.flatMap(type => type.isUnion() ? type.types : [type]).filter(
    (arm) => !checker.isTypeAssignableTo(arm, checker.getNeverType()),
  )
  const properties = new Map<string, { declaredIn: string; branches: CatalogPropBranch[]; typeReference?: NamedTypeReference }>()
  for (const arm of arms) {
    // TypeScript can qualify local aliases with an absolute build path.
    // Branch labels are descriptive and should be stable across checkouts.
    const armName = checker.typeToString(arm, declaration, typeFlags).replace(
      /import\("([^"]+)"\)\./gu,
      (qualifier, file: string) => repositoryPath(file).startsWith("packages/@liquidify/") ? "" : qualifier,
    )
    const discriminants = checker
      .getPropertiesOfType(arm)
      .flatMap((member) => {
        const memberType = checker.getTypeOfSymbolAtLocation(member, declaration)
        const values = (memberType.isUnion() ? memberType.types : [memberType]).filter(
          (value) => !(value.flags & ts.TypeFlags.Undefined),
        )
        return values.length === 1 && values[0]!.flags & (ts.TypeFlags.StringLiteral | ts.TypeFlags.NumberLiteral | ts.TypeFlags.BooleanLiteral)
          ? [
              `${member.name}: ${checker.typeToString(values[0]!, declaration, typeFlags)}${member.flags & ts.SymbolFlags.Optional ? " (optional)" : ""}`,
            ]
          : []
      })
      .join(", ")
    for (const prop of checker.getPropertiesOfType(arm)) {
      const declarations = prop.declarations ?? []
      const forbiddenDeclaration = (candidate: ts.Declaration) => {
        const annotation = ts.isPropertySignature(candidate) || ts.isPropertyDeclaration(candidate) ? candidate.type : undefined
        return !!annotation && !!(checker.getTypeFromTypeNode(annotation).flags & ts.TypeFlags.Never)
      }
      // An intersected generic parameter can merge declarations from several
      // constraint arms. Prefer a permitted origin (for example Icon's custom
      // glyph) rather than treating the first arm's optional-never as universal.
      const permittedDeclarations = declarations.filter((candidate) => !forbiddenDeclaration(candidate))
      const source = permittedDeclarations.find((candidate) =>
        candidate.getSourceFile().fileName.replaceAll("\\", "/").includes("/packages/@liquidify/"),
      )
      const propSource = source ?? permittedDeclarations[0]
      if (!propSource) continue
      const propType = checker.getTypeOfSymbolAtLocation(prop, declaration)
      // Optional never is exposed by the checker as undefined. Resolved
      // forbidden types still win over any permissive originating annotation.
      if (propType.flags & (ts.TypeFlags.Never | ts.TypeFlags.Undefined)) continue
      // Mapped XOR contracts expand to long Omit/Pick intersections. Preserve
      // the originating named form and the relevant exclusion, instead of
      // printing every independent state-axis permutation in the API table.
      const counterpartName = prop.name.startsWith("default")
        ? prop.name.charAt(7).toLowerCase() + prop.name.slice(8)
        : `default${prop.name.charAt(0).toUpperCase()}${prop.name.slice(1)}`
      const counterpart = checker.getPropertyOfType(arm, counterpartName)
      const excludesCounterpart =
        counterpart &&
        checker.getTypeOfSymbolAtLocation(counterpart, declaration).flags &
          (ts.TypeFlags.Never | ts.TypeFlags.Undefined)
      const name =
        armName.includes("Omit<") && armName.includes("Pick<")
          ? `${discriminants || armName.match(/\b[A-Za-z_$][\w$]*Props(?:<[^<>]*>)?/u)?.[0] || target.name}${excludesCounterpart ? ` (without ${counterpartName})` : ""}`
          : discriminants || armName
      const value = prop
        .getJsDocTags()
        .find((tag) => tag.name === "default" || tag.name === "defaultValue")
        ?.text?.map((part) => part.text)
        .join("")
        .trim()
      const branch: CatalogPropBranch = {
        name,
        type: propType.isUnion() && propType.types.some(part => part.flags & ts.TypeFlags.StringLiteral) && propType.types.every(part => part.flags & (ts.TypeFlags.StringLiteral | ts.TypeFlags.NumberLiteral | ts.TypeFlags.BooleanLiteral | ts.TypeFlags.Undefined | ts.TypeFlags.Null))
          ? propType.types.map(part => checker.typeToString(part, propSource, typeFlags)).join(" | ")
          : checker.typeToString(propType, propSource, typeFlags),
        required: (prop.flags & ts.SymbolFlags.Optional) === 0,
        description: ts
          .displayPartsToString(prop.getDocumentationComment(checker))
          .replace(/\s+/gu, " ")
          .replace(/\{@link ([^}]+?)\s+\}/gu, "{@link $1}")
          .trim(),
        ...(value ? { defaultValue: value } : {}),
      }
      if (callableEvidence) {
        const names = callableReferences(branch.type, checker, propSource)
        if (names.length) callableEvidence[prop.name] = [...new Set([...(callableEvidence[prop.name] ?? []), ...names])]
      }
      const record = properties.get(prop.getName()) ?? {
        typeReference: undefined,
        declaredIn: repositoryPath(propSource.getSourceFile().fileName),
        branches: [],
      }
      record.typeReference ??= namedTypeReference(checker, permittedDeclarations)
      record.branches.push(branch)
      properties.set(prop.getName(), record)
    }
  }
  return [...properties]
    .map(([name, { declaredIn, branches, typeReference }]) => {
      const first = branches[0]!
      const types = [...new Set(branches.map((branch) => branch.type))]
      const sameDefault = branches.every((branch) => branch.defaultValue === first.defaultValue)
      const differs =
        branches.length !== arms.length ||
        branches.some(
          (branch) =>
            branch.type !== first.type ||
            branch.required !== first.required ||
            branch.defaultValue !== first.defaultValue ||
            branch.description !== first.description,
        )
      return {
        name,
        type: types.length === 1 ? types[0]! : types.map((value) => `(${value})`).join(" | "),
        required: branches.length === arms.length && branches.every((branch) => branch.required),
        description: branches.find((branch) => branch.description)?.description ?? "",
        ...(sameDefault && branches.length === arms.length && first.defaultValue !== undefined ? { defaultValue: first.defaultValue } : {}),
        declaredIn,
        ...(typeReference ? { typeReference } : {}),
        ...(arms.length > 1 && differs
          ? { branches: [...new Map(branches.map((branch) => [JSON.stringify(branch), branch])).values()] }
          : {}),
      }
    })
    .sort((left, right) => left.name.localeCompare(right.name, "en"))
}
