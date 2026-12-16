import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { CodeBlock } from "./code-block"

it("preserves the CodeBlock public semantic contract", () => {
  const { container } = render(
    <CodeBlock
      labels={{ copy: "Copy", copied: "Copied", copyFailed: "Copy failed", code: "Code" }}
      source={"  unchanged\n"}
      tokens={[{ content: "incorrect" }]}
      filename="x.ts"
      showCopyButton={false}
      footer="Footer"
    />,
  )
  expect(container.querySelector("pre")?.textContent).toBe("  unchanged\n")
  expect(screen.queryByRole("button")).toBeNull()
  expect(screen.getByText("Footer")).toBeInTheDocument()
})

import { highlightCode } from "../../highlighting/shiki"
import { renderSsrAndHydrate } from "../../test-utils/ssr-harness"

it("composes semantic source and metadata through Text and hydrates without replacement", () => {
  const result = renderSsrAndHydrate(
    <CodeBlock
      labels={{ copy: "Copy", copied: "Copied", copyFailed: "Copy failed", code: "Code" }}
      source={"  <tag>\n"}
      filename="example.ts"
      languageLabel="TypeScript"
      actions={<button type="button">Action</button>}
    />,
  )
  expect(result.mismatches).toEqual([])
  expect(result.html).toContain('data-font-design="monospaced"')
  expect(result.html).toContain("&lt;tag&gt;")
  result.unmount()
})

describe("source fidelity and clipboard", () => {
  const source = '\tconst value = "Hola"\r\n\r\n'
  it("preserves all source bytes through highlighting and rendering", () => {
    const tokens = highlightCode(source, "ts")
    const { container } = render(
      <CodeBlock
        labels={{ copy: "Copy", copied: "Copied", copyFailed: "Copy failed", code: "Code" }}
        source={source}
        tokens={tokens}
      />,
    )
    expect(container.querySelector("pre")?.textContent).toBe(source)
    expect(tokens.map((token) => token.content).join("")).toBe(source)
  })
  it("falls back for unknown languages and mismatching precomputed tokens", () => {
    expect(highlightCode(source, "unknown")).toEqual([{ content: source }])
    const { container } = render(
      <CodeBlock
        labels={{ copy: "Copy", copied: "Copied", copyFailed: "Copy failed", code: "Code" }}
        source={source}
        tokens={[{ content: "wrong" }]}
      />,
    )
    expect(container.querySelector("pre")?.textContent).toBe(source)
  })
  it.each(["success", "failure"])("ignores a late %s after the source changes", async (result) => {
    const original = Object.getOwnPropertyDescriptor(navigator, "clipboard")
    let finish = () => {}
    const pending = new Promise<void>((resolve, reject) => {
      finish = () => (result === "success" ? resolve() : reject(new Error("denied")))
    })
    const writeText = vi.fn().mockReturnValueOnce(pending).mockResolvedValue(undefined)
    const labels = { copy: "Copy", copied: "Copied", copyFailed: "Copy failed", code: "Code" }
    vi.useFakeTimers()
    try {
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } })
      const { rerender } = render(<CodeBlock source="first" labels={labels} />)
      fireEvent.click(screen.getByRole("button", { name: "Copy" }))
      rerender(<CodeBlock source="second" labels={labels} />)
      await act(async () => finish())
      expect(screen.getByRole("status")).toBeEmptyDOMElement()
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "Copy" }))
      })
      expect(writeText).toHaveBeenLastCalledWith("second")
      expect(screen.getByRole("status")).toHaveTextContent("Copied")
      act(() => {
        vi.advanceTimersByTime(2000)
      })
      expect(screen.getByRole("status")).toBeEmptyDOMElement()
      expect(screen.getByRole("button", { name: "Copy" })).toBeEnabled()
    } finally {
      vi.useRealTimers()
      if (original) Object.defineProperty(navigator, "clipboard", original)
      else Reflect.deleteProperty(navigator, "clipboard")
    }
  })

  it("copies exact source and reports localized success", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } })
    render(
      <CodeBlock source={source} labels={{ copy: "Copiar", copied: "Copiado", copyFailed: "Error", code: "Código" }} />,
    )
    fireEvent.click(screen.getByRole("button", { name: "Copiar" }))
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Copiado"))
    expect(writeText).toHaveBeenCalledWith(source)
  })
  it("reports clipboard rejection and clears stale status when source changes", async () => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
    })
    const { rerender } = render(
      <CodeBlock
        labels={{ copy: "Copy", copied: "Copied", copyFailed: "Copy failed", code: "Code" }}
        source={source}
      />,
    )
    fireEvent.click(screen.getByRole("button", { name: "Copy" }))
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Copy failed"))
    rerender(
      <CodeBlock labels={{ copy: "Copy", copied: "Copied", copyFailed: "Copy failed", code: "Code" }} source="next" />,
    )
    expect(screen.getByRole("status")).toBeEmptyDOMElement()
  })
})

it("exposes accessible native content and labels", async () => {
  const { container } = render(
    <CodeBlock
      labels={{ copy: "Copy", copied: "Copied", copyFailed: "Copy failed", code: "Code" }}
      source="const answer = 42"
      filename="example.ts"
    />,
  )
  expect(await runAxeUnit(container)).toEqual([])
})
