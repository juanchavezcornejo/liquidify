import { createHighlighterCoreSync } from "shiki/core"
import { createJavaScriptRegexEngine } from "shiki/engine/javascript"
import astro from "shiki/langs/astro.mjs"
import css from "shiki/langs/css.mjs"
import diff from "shiki/langs/diff.mjs"
import javascript from "shiki/langs/javascript.mjs"
import json from "shiki/langs/json.mjs"
import jsx from "shiki/langs/jsx.mjs"
import shell from "shiki/langs/shellscript.mjs"
import tsx from "shiki/langs/tsx.mjs"
import typescript from "shiki/langs/typescript.mjs"

const tokenScopes = {
  comment: ["comment", "markup.deleted.diff"],
  keyword: ["keyword", "storage", "support.function"],
  literal: ["constant.language", "constant.other", "support.constant"],
  number: ["constant.numeric"],
  string: ["string", "markup.inserted.diff"],
  type: ["entity.name", "entity.other.attribute-name", "support.type", "support.class"],
  // Shell arguments are not quoted strings; keep package names and paths neutral.
  command: ["entity.name.command.shell", "support.function.builtin.shell"],
  argument: ["string.unquoted.argument.shell"],
  option: ["source.shell constant.other.option", "variable.other.normal.shell", "variable.other.bracket.shell"],
  "shell-string": ["string.quoted.single.shell", "string.quoted.double.shell"],
} as const

export type CodeTokenKind = keyof typeof tokenScopes
export interface CodeToken {
  content: string
  kind?: CodeTokenKind
}

// Theme colors are lookup IDs only. Rendering uses the existing CSS token classes.
const kinds = Object.keys(tokenScopes) as CodeTokenKind[]
const tokenColors = kinds.map((_, index) => `#${(index + 1).toString(16).padStart(6, "0")}`)
let highlighter: ReturnType<typeof createHighlighterCoreSync> | undefined
function getHighlighter() {
  highlighter ??= createHighlighterCoreSync({
    engine: createJavaScriptRegexEngine({ target: "ES2018" }),
    langs: [astro, css, diff, javascript, json, jsx, shell, typescript, tsx],
    themes: [
      {
        name: "liquidify-code-tokens",
        settings: [
          ...kinds.map((kind, index) => ({
            scope: [...tokenScopes[kind]],
            settings: { foreground: tokenColors[index] },
          })),
        ],
      },
    ],
  })
  return highlighter
}

const aliases: Record<string, string> = {
  js: "javascript",
  ts: "typescript",
  sh: "shellscript",
  bash: "shellscript",
  shell: "shellscript",
  text: "text",
  plain: "text",
  plaintext: "text",
  txt: "text",
}

export function codeLanguage(source: string, language?: string): string {
  if (language !== undefined) {
    const normalized = language.trim().toLowerCase()
    return aliases[normalized] ?? (normalized || "text")
  }
  // Older direct CodeBlock usages omit metadata; keep their source files intact.
  if (/^\s*---\r?\n/.test(source)) return "astro"
  if (/^\s*(?:pnpm|npm|npx|yarn|bun)(?:\s|$)/.test(source)) return "shellscript"
  return "tsx"
}

export function highlightCode(source: string, language?: string): CodeToken[] {
  const highlighter = getHighlighter()
  const lang = codeLanguage(source, language)
  if (!highlighter.getLoadedLanguages().includes(lang)) return [{ content: source }]
  const lines = highlighter.codeToTokensBase(source, { lang, theme: "liquidify-code-tokens" })
  const endings = source.match(/\r\n|\n|\r/g) ?? []
  return lines.flatMap((line, index) => [
    ...line.map((token) => ({
      content: token.content,
      kind: kinds[tokenColors.indexOf(token.color?.toLowerCase() ?? "")],
    })),
    ...(endings[index] !== undefined ? [{ content: endings[index] }] : []),
  ])
}
