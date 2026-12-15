import { access, readFile } from "node:fs/promises"
import { dirname, extname, relative, resolve } from "node:path"
import ts from "typescript-classic"
import { hash } from "../build.mjs"

const vars = (text) => [...text.matchAll(/var\(\s*(--lq-[\w-]+)/g)].map((m) => m[1])
const stripComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "")
async function file(path) {
  try {
    await access(path)
    return path
  } catch {
    return undefined
  }
}
export async function declarationSource(root, path, read = (filePath) => readFile(filePath, "utf8")) {
  const mapPath = await file(`${path}.map`)
  const map = mapPath ? JSON.parse(await read(mapPath)) : undefined
  const origin = map?.sources?.length === 1 ? map.sources[0] : undefined
  const target = typeof origin === "string" ? resolve(dirname(path), map.sourceRoot ?? "", origin) : undefined
  if (
    !target?.startsWith(`${resolve(root)}/`) ||
    !/\.tsx?$/.test(target) ||
    target.endsWith(".d.ts") ||
    !(await file(target))
  )
    return undefined
  return target
}

async function moduleFile(path) {
  for (const candidate of [path, ...[".ts", ".tsx", ".js", "/index.ts", "/index.tsx"].map((s) => path + s)])
    if (extname(candidate) && (await file(candidate))) return candidate
}
// Split CSS at top-level delimiters only (commas in :is(), strings, etc. stay intact).
function split(text, delimiter) {
  let depth = 0,
    quote,
    start = 0
  const result = []
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quote) {
      if (c === "\\") i++
      else if (c === quote) quote = undefined
      continue
    }
    if (c === '"' || c === "'") quote = c
    else if (c === "(" || c === "[") depth++
    else if (c === ")" || c === "]") depth--
    else if (!depth && c === delimiter) {
      result.push(text.slice(start, i))
      start = i + 1
    }
  }
  result.push(text.slice(start))
  return result
}
/** Read leaf rules, recursing through @media/@supports and keyframes. */
export function cssRules(css, parent = "") {
  css = stripComments(css)
  const rules = []
  let start = 0,
    quote,
    depth = 0,
    open = -1
  for (let i = 0; i < css.length; i++) {
    const c = css[i]
    if (quote) {
      if (c === "\\") i++
      else if (c === quote) quote = undefined
      continue
    }
    if (c === '"' || c === "'") {
      quote = c
      continue
    }
    if (c === ";" && !depth) start = i + 1
    if (c === "{") {
      if (!depth) open = i
      depth++
    }
    if (c === "}" && --depth === 0) {
      const selector = css.slice(start, open).trim(),
        body = css.slice(open + 1, i)
      if (selector.startsWith("@")) rules.push(...cssRules(body, selector))
      else rules.push({ selector, body, parent })
      start = i + 1
    } else if (c !== "}") {
      /* brace depth changes only above */
    }
  }
  return rules
}

/** Implementation-led token inventory. No spec prefixes or catalog-wide expansion. */
export async function componentTokens(root, component, tokens) {
  const sources = {},
    classes = new Set(),
    attributes = new Set(),
    requested = new Set(),
    defined = new Set(),
    diagnostics = new Set()
  const visited = new Set(),
    styles = new Set(),
    seenCss = new Set(),
    rules = []
  async function read(path) {
    const text = await readFile(path, "utf8")
    sources[relative(root, path)] = hash(text)
    return text
  }
  async function resolveImport(specifier, from) {
    if (specifier.startsWith(".")) return moduleFile(resolve(dirname(from), specifier.replace(/\.js$/, "")))
    const match = specifier.match(/^@liquidify\/([^/]+)(?:\/(.*))?$/)
    if (!match) return undefined
    const pkg = resolve(root, "packages/@liquidify", match[1]),
      subpath = match[2]
    if (subpath?.endsWith(".css")) {
      const manifest = JSON.parse(await read(resolve(pkg, "package.json")))
      const target = manifest.exports?.[`./${subpath}`]
      if (typeof target === "string") return file(resolve(pkg, target))
    }
    return moduleFile(resolve(pkg, "src", subpath ?? "index"))
  }
  async function source(path, names) {
    const key = `${path}:${[...(names ?? [])].sort().join(",")}`
    if (visited.has(key)) return
    visited.add(key)
    const text = await read(path)
    // Root-only exports can be discovered through generated declarations.
    // Their declaration maps identify the implementation whose classes and
    // shared dependencies actually determine styling. Keep both in evidence.
    if (path.endsWith(".d.ts")) {
      const target = await declarationSource(root, path, read)
      if (!target) {
        diagnostics.add(`Token usage: unresolved declaration source for ${relative(root, path)}`)
        return
      }
      await source(target, names)
      return
    }
    const tree = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true)
    // useRowBounds writes <literal-prefix>-min/-max at runtime. These are
    // internal row counts, not missing public design tokens. Resolve the
    // actual shared import (including aliases), never an unrelated same-name
    // function. The shared implementation is also followed below as evidence.
    const rowBoundsImports = new Set()
    for (const statement of tree.statements) {
      if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue
      const bindings = statement.importClause?.namedBindings
      if (!bindings || !ts.isNamedImports(bindings)) continue
      if (
        (await resolveImport(statement.moduleSpecifier.text, path)) !==
        resolve(root, "packages/@liquidify/react/src/shared/use-row-bounds.ts")
      )
        continue
      for (const binding of bindings.elements)
        if (!binding.isTypeOnly && (binding.propertyName?.text ?? binding.name.text) === "useRowBounds")
          rowBoundsImports.add(binding.name.text)
    }
    // Follow named barrel exports instead of pulling in unrelated components.
    const barrel = tree.statements.every(
      (s) =>
        ts.isExportDeclaration(s) ||
        ts.isImportDeclaration(s) ||
        ts.isInterfaceDeclaration(s) ||
        ts.isTypeAliasDeclaration(s) ||
        ts.isEmptyStatement(s),
    )
    for (const statement of tree.statements) {
      if (ts.isImportDeclaration(statement) || ts.isExportDeclaration(statement)) {
        if (!statement.moduleSpecifier || statement.isTypeOnly || statement.importClause?.isTypeOnly) continue
        let selected
        if (
          ts.isExportDeclaration(statement) &&
          names &&
          statement.exportClause &&
          ts.isNamedExports(statement.exportClause)
        ) {
          selected = statement.exportClause.elements
            .filter((e) => !e.isTypeOnly && names.has(e.name.text))
            .map((e) => e.propertyName?.text ?? e.name.text)
          if (!selected.length) continue
        } else if (
          ts.isImportDeclaration(statement) &&
          statement.importClause?.namedBindings &&
          ts.isNamedImports(statement.importClause.namedBindings)
        ) {
          selected = statement.importClause.namedBindings.elements
            .filter((e) => !e.isTypeOnly)
            .map((e) => e.propertyName?.text ?? e.name.text)
          if (!selected.length && !statement.importClause.name) continue
        }
        const specifier = statement.moduleSpecifier.text
        if (!specifier.startsWith(".") && !specifier.startsWith("@liquidify/")) continue
        const target = await resolveImport(specifier, path)
        if (!target) {
          diagnostics.add(`Token usage: unresolved implementation dependency ${specifier} in ${relative(root, path)}`)
          continue
        }
        if (target.endsWith(".css")) styles.add(target)
        else await source(target, selected ? new Set(selected) : undefined)
      }
    }
    if (barrel) return
    function visit(node) {
      if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && rowBoundsImports.has(node.expression.text)) {
        const prefix = node.arguments[1]
        if (prefix && ts.isStringLiteralLike(prefix) && /^--lq-[\w-]+-rows$/.test(prefix.text)) {
          defined.add(`${prefix.text}-min`)
          defined.add(`${prefix.text}-max`)
        }
      }
      if (ts.isJsxAttribute(node)) attributes.add(node.name.getText(tree))
      if (
        ts.isStringLiteralLike(node) ||
        ts.isTemplateHead(node) ||
        ts.isTemplateMiddle(node) ||
        ts.isTemplateTail(node)
      ) {
        const value = node.text
        if (/^data-[\w-]+$/.test(value)) attributes.add(value)
        for (const name of vars(value)) requested.add(name)
        if (/^--lq-[\w-]+$/.test(value)) {
          if (tokens.has(value)) requested.add(value)
          else defined.add(value)
        }
        for (const match of value.matchAll(/(?:^|\s)(lq-[\w-]+)(?=\s|$)/g)) classes.add(match[1])
        if (/var\(\s*--lq-[\w-]*$/.test(value))
          diagnostics.add(`Token usage: computed token name in ${relative(root, path)} needs resolution`)
      }
      ts.forEachChild(node, visit)
    }
    visit(tree)
    // Component modules can be imported without their CSS side-effect subpath.
    const match = path.match(/\/react\/src\/components\/([^/]+)\//)
    if (match) {
      const css = await file(resolve(root, "packages/@liquidify/react/src/styles/components", `${match[1]}.css`))
      if (css) styles.add(css)
    }
  }
  async function css(path) {
    if (seenCss.has(path)) return
    seenCss.add(path)
    const raw = await read(path)
    for (const match of raw.matchAll(/@internal-css-var\s+(--lq-[\w-]+)/g)) defined.add(match[1])
    const text = stripComments(raw)
    // Public token files define values, not component usage.
    if (path.endsWith("/variables.css")) return
    for (const match of text.matchAll(/@import\s+["']([^"']+)["']/g)) {
      const target = match[1].startsWith(".")
        ? await file(resolve(dirname(path), match[1]))
        : await resolveImport(match[1], path)
      if (target) await css(target)
      else diagnostics.add(`Token usage: unresolved stylesheet ${match[1]}`)
    }
    rules.push(...cssRules(text).map((rule) => ({ ...rule, path })))
  }
  await source(resolve(root, component.sourcePath))
  for (const member of component.linkedComponents ?? []) await source(resolve(root, member.sourcePath))
  for (const path of styles) await css(path)
  function applicable(selector) {
    const names = [...selector.matchAll(/\.([a-zA-Z_][\w-]*)/g)].map((m) => m[1])
    if (names.length) return names.every((name) => classes.has(name))
    // Root and theme rules are inherited by every component; bare attribute
    // selectors apply only to attributes emitted by this dependency graph.
    return (
      /:root|data-lq-theme|data-theme/.test(selector) ||
      [...selector.matchAll(/\[(data-[\w-]+)/g)].some((m) => attributes.has(m[1]))
    )
  }
  const animations = new Set()
  const included = rules.filter((rule) => split(rule.selector, ",").some(applicable))
  for (const rule of included)
    for (const m of rule.body.matchAll(/(?:animation(?:-name)?)\s*:\s*([^;]+)/g))
      for (const name of m[1].match(/\blq-[\w-]+\b/g) ?? []) animations.add(name)
  included.push(
    ...rules.filter(
      (rule) =>
        /@(?:-webkit-)?keyframes\s+(.+)/.test(rule.parent) && animations.has(rule.parent.match(/keyframes\s+(.+)/)[1]),
    ),
  )
  const definitions = new Map()
  for (const rule of included) {
    for (const declaration of split(rule.body, ";")) {
      const colon = declaration.indexOf(":")
      if (colon < 0) continue
      const property = declaration.slice(0, colon).trim(),
        value = declaration.slice(colon + 1)
      if (property.startsWith("--")) {
        defined.add(property)
        definitions.set(property, [...(definitions.get(property) ?? []), value])
      } else for (const name of vars(value)) requested.add(name)
    }
  }
  // Resolve aliases transitively, preserving exact declared theme values in output.
  const names = new Set(),
    resolvedVariables = new Set()
  function include(name) {
    if (resolvedVariables.has(name)) return
    resolvedVariables.add(name)
    for (const value of definitions.get(name) ?? []) for (const dependency of vars(value)) include(dependency)
    if (!tokens.has(name)) {
      if (!defined.has(name))
        diagnostics.add(`Token usage: unresolved variable ${name}; verify its public or internal definition`)
      return
    }
    names.add(name)
    for (const value of Object.values(tokens.get(name))) for (const dependency of vars(value)) include(dependency)
  }
  for (const name of requested) include(name)
  return { names: [...names].sort(), sources, diagnostics: [...diagnostics].sort() }
}
