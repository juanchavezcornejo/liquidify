import { readdir, readFile } from "node:fs/promises"
import { relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import ts from "typescript-classic"

const root = fileURLToPath(new URL("../", import.meta.url))
const ignored = /(?:\/documentation\/|\/node_modules\/|\/(?:test-utils|story-kit)\/|\.(?:test|spec|stories|matrix)\.)/
const textAttribute = /^(?:aria-(?:label|description|valuetext|roledescription)|alt|title|placeholder)$/

/** Analyze text sinks rather than banning technical strings or matching English words. */
export function inspectProgram(program, files) {
  const checker = program.getTypeChecker()
  const problems = []
  const report = (node, detail) => {
    const file = node.getSourceFile()
    const { line, character } = file.getLineAndCharacterOfPosition(node.getStart(file))
    problems.push({ file: file.fileName, line: line + 1, column: character + 1, detail })
  }
  function inspectValue(node, origin, seen = new Set()) {
    if (!node || seen.has(node)) return
    seen.add(node)
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isJsxText(node)) {
      if (node.text.trim()) report(origin, `Built-in user text: ${JSON.stringify(node.text)}`)
      return
    }
    if (ts.isTemplateExpression(node)) {
      if (node.head.text.trim() || node.templateSpans.some((span) => span.literal.text.trim()))
        report(origin, "Built-in text interpolation")
      for (const span of node.templateSpans) inspectValue(span.expression, origin, seen)
      return
    }
    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node) || ts.isJsxFragment(node)) return
    if (ts.isConditionalExpression(node)) {
      inspectValue(node.whenTrue, origin, seen)
      inspectValue(node.whenFalse, origin, seen)
      return
    }
    if (ts.isBinaryExpression(node)) {
      if (node.operatorToken.kind !== ts.SyntaxKind.AmpersandAmpersandToken) inspectValue(node.left, origin, seen)
      inspectValue(node.right, origin, seen)
      return
    }
    if (ts.isCallExpression(node)) {
      const callName = node.expression.getText()
      if (/^(?:requireText|requireTextCallback)$/.test(callName)) {
        inspectValue(node.arguments[0], origin, seen)
        return
      }
      // Every function's own JSX is inspected independently. Follow only local return values here.
      const signature = checker.getResolvedSignature(node)
      const declaration = signature?.declaration
      if (declaration?.body && !ignored.test(declaration.getSourceFile().fileName)) {
        if (ts.isBlock(declaration.body)) {
          const returns = (part) => {
            if (ts.isReturnStatement(part)) inspectValue(part.expression, origin, seen)
            else if (!ts.isFunctionLike(part)) ts.forEachChild(part, returns)
          }
          ts.forEachChild(declaration.body, returns)
        } else inspectValue(declaration.body, origin, seen)
      }
      // Consumer data is allowed; built-in literal arguments are not text provenance.
      if (
        /^(?:String|Number)$/.test(callName) &&
        node.arguments[0] &&
        checker.getTypeAtLocation(node.arguments[0]).flags & ts.TypeFlags.NumberLike
      )
        report(origin, "Format displayed values in the consumer")
      return
    }
    if (ts.isIdentifier(node) || ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node)) {
      let symbol = checker.getSymbolAtLocation(ts.isPropertyAccessExpression(node) ? node.name : node)
      if (symbol && symbol.flags & ts.SymbolFlags.Alias) symbol = checker.getAliasedSymbol(symbol)
      for (const declaration of symbol?.declarations ?? []) {
        if (ignored.test(declaration.getSourceFile().fileName)) continue
        if (declaration.initializer) inspectValue(declaration.initializer, origin, seen)
      }
      return
    }
    if (ts.isObjectLiteralExpression(node)) {
      for (const prop of node.properties)
        if (ts.isPropertyAssignment(prop)) inspectValue(prop.initializer, origin, seen)
      return
    }
    if (ts.isArrowFunction(node) || ts.isFunctionExpression(node)) {
      if (!ts.isBlock(node.body)) inspectValue(node.body, origin, seen)
      return
    }
    ts.forEachChild(node, (child) => inspectValue(child, origin, seen))
  }
  for (const name of files) {
    const file = program.getSourceFile(name)
    if (!file) continue
    const walk = (node) => {
      if (ts.isCallExpression(node) && /^(?:jsx|jsxs|jsxDEV)\d*$/.test(node.expression.getText(file))) {
        const props = node.arguments[1]
        if (props && ts.isObjectLiteralExpression(props))
          for (const prop of props.properties) {
            if (!ts.isPropertyAssignment(prop)) continue
            const key = ts.isStringLiteral(prop.name) ? prop.name.text : prop.name.getText(file)
            if (key === "children" || textAttribute.test(key)) inspectValue(prop.initializer, prop)
          }
      }
      if (
        ts.isCallExpression(node) &&
        ts.isPropertyAccessExpression(node.expression) &&
        node.expression.name.text === "setAttribute" &&
        node.arguments[0] &&
        ts.isStringLiteral(node.arguments[0]) &&
        textAttribute.test(node.arguments[0].text)
      )
        inspectValue(node.arguments[1], node)
      if (
        ts.isBinaryExpression(node) &&
        node.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
        ts.isPropertyAccessExpression(node.left) &&
        /^(?:textContent|innerText|title|alt|placeholder)$/.test(node.left.name.text)
      )
        inspectValue(node.right, node)

      if (ts.isJsxText(node)) inspectValue(node, node)
      else if (ts.isJsxAttribute(node) && textAttribute.test(node.name.getText(file))) {
        inspectValue(node.initializer, node)
      } else if (ts.isJsxExpression(node) && !ts.isJsxAttribute(node.parent)) inspectValue(node.expression, node)
      else if (
        (ts.isNewExpression(node) || ts.isCallExpression(node)) &&
        /\bIntl\.|\.toLocale(?:String|DateString|TimeString|UpperCase|LowerCase)\s*$/.test(
          node.expression.getText(file),
        )
      )
        report(node, "Localization belongs to the consumer")
      ts.forEachChild(node, walk)
    }
    walk(file)
  }
  return [...new Map(problems.map((p) => [`${p.file}:${p.line}:${p.column}:${p.detail}`, p])).values()]
}

async function sources(dir) {
  const output = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const name = resolve(dir, entry.name)
    if (ignored.test(name)) continue
    if (entry.isDirectory()) output.push(...(await sources(name)))
    else if (/\.[cm]?[jt]sx?$/.test(name)) output.push(name)
  }
  return output
}

export async function checkConsumerText() {
  const files = (
    await Promise.all(
      ["react", "glass", "motion", "tokens"].map((name) => sources(resolve(root, `packages/@liquidify/${name}/src`))),
    )
  ).flat()
  if (process.argv.includes("--built")) {
    for (const name of ["react", "glass", "motion", "tokens"])
      files.push(
        ...(await sources(resolve(root, `packages/@liquidify/${name}/dist`))).filter((file) => !file.endsWith(".d.ts")),
      )
  }
  const program = ts.createProgram(files, {
    allowJs: true,
    jsx: ts.JsxEmit.ReactJSX,
    target: ts.ScriptTarget.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    module: ts.ModuleKind.ESNext,
    skipLibCheck: true,
  })
  const problems = inspectProgram(program, files)
  for (const name of await sourcesCss(resolve(root, "packages"))) {
    const css = (await readFile(name, "utf8")).replace(/\/\*[\s\S]*?\*\//g, "")
    if (/(?:^|[;{\s])content\s*:\s*["'][^"'\s][^"']*["']/.test(css))
      problems.push({ file: name, line: 1, column: 1, detail: "Built-in CSS text content" })
  }
  return problems
}
async function sourcesCss(dir) {
  const output = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (["node_modules", "dist", "build"].includes(entry.name)) continue
    const name = resolve(dir, entry.name)
    if (entry.isDirectory()) output.push(...(await sourcesCss(name)))
    else if (name.endsWith(".css")) output.push(name)
  }
  return output
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const problems = await checkConsumerText()
  for (const p of problems) console.error(`${relative(root, p.file)}:${p.line}:${p.column}: ${p.detail}`)
  console.log(`Consumer text: ${problems.length} problem(s).`)
  if (problems.length) process.exitCode = 1
}
