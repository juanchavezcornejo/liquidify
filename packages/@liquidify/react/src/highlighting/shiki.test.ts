import { describe, expect, it } from "vitest"
import { codeLanguage, highlightCode } from "./shiki"

describe("optional Shiki adapter", () => {
  it.each([
    ["---\ntitle: Demo\n---", undefined, "astro"],
    ["  pnpm install @liquidify/react", undefined, "shellscript"],
    ["<Button>Save</Button>", undefined, "tsx"],
    ["pnpm install", " TS ", "typescript"],
    ["<Button />", " ", "text"],
    ["source", "plaintext", "text"],
  ])("resolves source metadata without changing source %s", (source, language, expected) => {
    expect(codeLanguage(source, language)).toBe(expected)
  })

  it.each([
    ["---\ntitle: Demo\n---\n<h1>Hello</h1>", undefined],
    ["pnpm install @liquidify/react", undefined],
    ["<Button>Save</Button>", undefined],
    ["\tunchanged\r\nsource\r\n", "plaintext"],
    ["const empty = ''", "javascript"],
  ])("preserves exact source through inferred and explicit languages", (source, language) => {
    expect(
      highlightCode(source, language)
        .map((token) => token.content)
        .join(""),
    ).toBe(source)
  })
})
