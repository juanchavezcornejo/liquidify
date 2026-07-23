import { readFileSync } from "node:fs"
import { createInterface } from "node:readline"
// typescript@7 (native-preview) drops the classic compiler API this script
// relies on. Pin the real 5.x API via alias.
import * as ts from "typescript-classic"

// Underscore-prefixed so check.py's discover_checkers() skips it (mirrors
// _tsdoc_parse.ts). Invoked by scripts/checks/public_api_snapshot.py and by
// scripts/public_api_snapshot.py (the standalone regenerate CLI).
//
// Reads one absolute path to a rolled-up `.d.ts` per stdin line (tsup's dts
// bundler — or rollup-plugin-dts generally — always emits ONE self-contained
// declaration file per entry: every locally-declared symbol as an unexported
// `declare const/function/class/interface/type/enum`, with the public
// surface named ONCE in a trailing `export { A, type B, C as D };`
// statement, plus any `export { X } from "other-package"` re-export
// passthroughs). No type-checker/Program is needed — this is a pure
// syntactic walk of one already-resolved file.
//
// For each input file, prints one NDJSON line:
//   {"file": "<path>", "exports": {"<name>": {"kind": ..., "signature": ...,
//   "typeOnly": bool} | {"kind": "re-export", "from": "<module>", "typeOnly": bool}}}
//
// "signature" is the declaration's own source text (JSDoc/leading trivia
// excluded via getStart(sf, false)), whitespace-collapsed — stable across
// pure reformatting, sensitive to any real name/type/shape change. This is
// intentionally NOT full checker-resolved type text (no ts.Program): cheap,
// dependency-free, and sufficient to catch renames/removals/signature
// drift — the "public_api_snapshot" gate's whole job (LQ-audit Phase 4
// §12/§14 — "a checked public API report … renames require explicit
// snapshot acceptance").

interface LocalDecl {
  kind: string
  text: string
}

interface ExportEntry {
  kind: string
  signature?: string
  from?: string
  typeOnly: boolean
}

function collapse(text: string): string {
  return text.replace(/\s+/g, " ").trim()
}

function declKind(node: ts.Node): string {
  if (ts.isFunctionDeclaration(node)) return "function"
  if (ts.isClassDeclaration(node)) return "class"
  if (ts.isInterfaceDeclaration(node)) return "interface"
  if (ts.isTypeAliasDeclaration(node)) return "type"
  if (ts.isEnumDeclaration(node)) return "enum"
  if (ts.isModuleDeclaration(node)) return "namespace"
  return "value"
}

function nodeText(node: ts.Node, sf: ts.SourceFile): string {
  return collapse(sf.text.slice(node.getStart(sf, false), node.getEnd()))
}

function extractOne(filePath: string): { file: string; exports: Record<string, ExportEntry> } {
  const contents = readFileSync(filePath, "utf8")
  const sf = ts.createSourceFile(filePath, contents, ts.ScriptTarget.Latest, true)

  const declMap = new Map<string, LocalDecl>()
  const exportsOut: Record<string, ExportEntry> = {}

  const remember = (name: string | undefined, kind: string, node: ts.Node) => {
    if (!name) return
    declMap.set(name, { kind, text: nodeText(node, sf) })
  }

  for (const stmt of sf.statements) {
    if (ts.isVariableStatement(stmt)) {
      for (const decl of stmt.declarationList.declarations) {
        if (ts.isIdentifier(decl.name)) remember(decl.name.text, "value", stmt)
      }
      continue
    }
    if (
      ts.isFunctionDeclaration(stmt) ||
      ts.isClassDeclaration(stmt) ||
      ts.isInterfaceDeclaration(stmt) ||
      ts.isTypeAliasDeclaration(stmt) ||
      ts.isEnumDeclaration(stmt) ||
      ts.isModuleDeclaration(stmt)
    ) {
      const name = stmt.name && "text" in stmt.name ? (stmt.name as ts.Identifier).text : undefined
      remember(name, declKind(stmt), stmt)
      // A directly-`export`-modified statement (rare in a rolled-up bundle,
      // but not guaranteed absent) is itself part of the public surface.
      const hasExportModifier = (ts.getCombinedModifierFlags(stmt as ts.Declaration) & ts.ModifierFlags.Export) !== 0
      if (hasExportModifier && name) {
        exportsOut[name] = { kind: declKind(stmt), signature: nodeText(stmt, sf), typeOnly: false }
      }
    }
  }

  for (const stmt of sf.statements) {
    if (!ts.isExportDeclaration(stmt)) continue
    const clause = stmt.exportClause
    if (!clause || !ts.isNamedExports(clause)) continue

    const fromModule =
      stmt.moduleSpecifier && ts.isStringLiteral(stmt.moduleSpecifier) ? stmt.moduleSpecifier.text : undefined

    for (const el of clause.elements) {
      const exportedName = el.name.text
      const typeOnly = Boolean(el.isTypeOnly || stmt.isTypeOnly)

      if (fromModule) {
        exportsOut[exportedName] = { kind: "re-export", from: fromModule, typeOnly }
        continue
      }

      const localName = el.propertyName ? el.propertyName.text : exportedName
      const local = declMap.get(localName)
      exportsOut[exportedName] = local
        ? { kind: local.kind, signature: local.text, typeOnly }
        : { kind: "unknown", typeOnly }
    }
  }

  return { file: filePath, exports: exportsOut }
}

async function main() {
  const rl = createInterface({ input: process.stdin, terminal: false })
  const paths: string[] = []
  for await (const line of rl) {
    const trimmed = line.trim()
    if (trimmed) paths.push(trimmed)
  }

  for (const p of paths) {
    try {
      console.log(JSON.stringify(extractOne(p)))
    } catch (e) {
      console.log(JSON.stringify({ file: p, error: e instanceof Error ? e.message : String(e) }))
    }
  }
}

main()
