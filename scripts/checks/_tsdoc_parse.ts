import { existsSync, readFileSync } from "node:fs"
import { createInterface } from "node:readline"
import { TSDocConfiguration, TSDocParser, TSDocTagDefinition, TSDocTagSyntaxKind } from "@microsoft/tsdoc"
// typescript@7 (native-preview) drops the classic compiler API this script
// relies on (createSourceFile/ScriptTarget). Pin the real 5.x API via alias.
import * as ts from "typescript-classic"

const errorsOnly = process.argv.includes("--errors-only")

const configuration = new TSDocConfiguration()
configuration.addTagDefinition(
  new TSDocTagDefinition({ tagName: "@referenceType", syntaxKind: TSDocTagSyntaxKind.BlockTag }),
)
const parser = new TSDocParser(configuration)

interface SyntaxErrorInfo {
  line: number
  message: string
}

interface Block {
  line: number
  symbol: string
  present: true
  syntaxErrors: SyntaxErrorInfo[]
}

interface FileResult {
  file: string
  blocks: Block[]
}

function getSymbol(node: ts.Node, sf: ts.SourceFile): string {
  if (ts.isVariableStatement(node)) {
    return node.declarationList.declarations[0]?.name?.getText(sf) ?? ""
  }
  if (ts.isFunctionDeclaration(node)) {
    return node.name?.getText(sf) ?? ""
  }
  if (ts.isClassDeclaration(node)) {
    return node.name?.getText(sf) ?? ""
  }
  if (ts.isInterfaceDeclaration(node)) {
    return node.name?.getText(sf) ?? ""
  }
  if (ts.isTypeAliasDeclaration(node)) {
    return node.name?.getText(sf) ?? ""
  }
  if (ts.isEnumDeclaration(node)) {
    return node.name?.getText(sf) ?? ""
  }
  if (ts.isMethodDeclaration(node)) {
    return node.name?.getText(sf) ?? ""
  }
  if (ts.isPropertyDeclaration(node)) {
    return node.name?.getText(sf) ?? ""
  }
  if (ts.isGetAccessor(node)) {
    return node.name?.getText(sf) ?? ""
  }
  if (ts.isSetAccessor(node)) {
    return node.name?.getText(sf) ?? ""
  }
  if (ts.isConstructorDeclaration(node)) {
    return "constructor"
  }
  return ""
}

function extractBlocks(node: ts.Node, sf: ts.SourceFile): Block[] {
  const blocks: Block[] = []
  walk(node, sf, blocks)
  return blocks
}

function walk(node: ts.Node, sf: ts.SourceFile, blocks: Block[]): void {
  const jsDoc = (node as { jsDoc?: ts.JSDoc[] }).jsDoc
  if (jsDoc && jsDoc.length > 0) {
    for (const doc of jsDoc) {
      const commentText = doc.getText(sf)
      const line = sf.getLineAndCharacterOfPosition(doc.pos).line + 1
      const symbol = getSymbol(node, sf)

      const parseResult = parser.parseString(commentText)
      const syntaxErrors: SyntaxErrorInfo[] = parseResult.log.messages.map((msg) => ({
        line: sf.getLineAndCharacterOfPosition(doc.pos + msg.textRange.pos).line + 1,
        message: msg.unformattedText,
      }))

      blocks.push({
        line,
        symbol,
        present: true,
        syntaxErrors,
      })
    }
  }
  ts.forEachChild(node, (child) => walk(child, sf, blocks))
}

function parseFile(filePath: string): FileResult {
  try {
    if (!existsSync(filePath)) {
      process.stderr.write(`_tsdoc_parse.ts: file not found: ${filePath}\n`)
      return { file: filePath, blocks: [] }
    }

    const source = readFileSync(filePath, "utf-8")
    const sf = ts.createSourceFile(filePath, source, ts.ScriptTarget.Latest, false)

    const blocks = extractBlocks(sf, sf)
    return { file: filePath, blocks }
  } catch (e) {
    process.stderr.write(`_tsdoc_parse.ts: error parsing ${filePath}: ${(e as Error).message}\n`)
    return { file: filePath, blocks: [] }
  }
}

const rl = createInterface({ input: process.stdin })

rl.on("line", (line: string) => {
  const filePath = line.trim()
  if (!filePath) {
    return
  }

  const result = parseFile(filePath)

  if (errorsOnly && result.blocks.every((b) => b.syntaxErrors.length === 0)) {
    return
  }

  process.stdout.write(`${JSON.stringify(result)}\n`)
})
