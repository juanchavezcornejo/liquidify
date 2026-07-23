import { existsSync, readFileSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { createInterface } from "node:readline"
// typescript@7 (native-preview) drops the classic compiler API this script
// relies on. Pin the real 5.x API via alias.
import * as ts from "typescript-classic"

// Underscore-prefixed so check.py's discover_checkers() skips it (mirrors
// _tsdoc_parse.ts). Invoked by scripts/checks/public_api_snapshot.py and by
// scripts/public_api_snapshot.py (the standalone regenerate CLI).
//
// Reads one absolute path to an entry `.d.ts` per stdin line. Historically
// tsup's dts bundler emitted ONE self-contained rolled-up file per entry, so a
// single syntactic walk saw the whole surface. TS7's compiler drops the
// rollup-plugin-dts bundler, so declarations are now emitted per-file by raw
// `tsc` and an entry is typically a thin barrel of `export * from "./x.js"` /
// `export { A } from "./x.js"` re-exports. To recover the full surface without
// a type-checker/Program, this walk RESOLVES relative (in-package) re-export
// targets and recurses into them (memoised, cycle-guarded); bare-specifier
// (cross-package) re-exports stay opaque `re-export` passthroughs as before.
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

// A relative specifier is in-package and its target `.d.ts` can be read and
// recursed into; a bare specifier (`react`, `@liquidify/glass`) is another
// package's surface, kept opaque. `.js` maps to the sibling `.d.ts`; a
// directory maps to its `index.d.ts` — mirroring node16 resolution.
function resolveLocalDts(fromFile: string, spec: string): string | undefined {
  if (!spec.startsWith("./") && !spec.startsWith("../")) return undefined
  const base = resolve(dirname(fromFile), spec.replace(/\.js$/, ""))
  if (existsSync(`${base}.d.ts`)) return `${base}.d.ts`
  if (existsSync(`${base}/index.d.ts`)) return `${base}/index.d.ts`
  return undefined
}

function extractOne(
  filePath: string,
  memo: Map<string, Record<string, ExportEntry>> = new Map(),
  stack: Set<string> = new Set(),
): { file: string; exports: Record<string, ExportEntry> } {
  const cached = memo.get(filePath)
  if (cached) return { file: filePath, exports: cached }
  // Re-export cycle: return what is known so far rather than recursing forever.
  if (stack.has(filePath)) return { file: filePath, exports: {} }
  stack.add(filePath)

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
      // Raw `tsc` keeps the export inline (`export declare const Foo = …`)
      // where the old dts bundler rewrote it to a trailing `export { Foo }`.
      // A directly-exported const IS public surface, so record it here — the
      // export-declaration pass below only sees `export { … }` statements.
      const exported = (ts.getCombinedModifierFlags(stmt) & ts.ModifierFlags.Export) !== 0
      for (const decl of stmt.declarationList.declarations) {
        if (!ts.isIdentifier(decl.name)) continue
        remember(decl.name.text, "value", stmt)
        if (exported) {
          exportsOut[decl.name.text] = { kind: "value", signature: nodeText(stmt, sf), typeOnly: false }
        }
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
    const fromModule =
      stmt.moduleSpecifier && ts.isStringLiteral(stmt.moduleSpecifier) ? stmt.moduleSpecifier.text : undefined

    const clause = stmt.exportClause

    // `export * from "./x.js"` — no clause. Resolve in-package targets and
    // merge their surface; a bare specifier's star is opaque and skipped
    // (matches the pre-TS7 bundler, which inlined only in-package sources).
    if (!clause) {
      if (!fromModule) continue
      const target = resolveLocalDts(filePath, fromModule)
      if (!target) continue
      const nested = extractOne(target, memo, stack).exports
      const starTypeOnly = Boolean(stmt.isTypeOnly)
      for (const [name, entry] of Object.entries(nested)) {
        if (name in exportsOut) continue
        exportsOut[name] = starTypeOnly ? { ...entry, typeOnly: true } : entry
      }
      continue
    }

    if (!ts.isNamedExports(clause)) continue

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

  stack.delete(filePath)
  memo.set(filePath, exportsOut)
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
