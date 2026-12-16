import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { Button } from "../components/button/button"
import { CodeBlock } from "../components/code-block/code-block"
import { DatePicker } from "../components/date-picker/date-picker"
import { Gauge } from "../components/gauge/gauge"
import { Link } from "../components/link/link"
import { Stepper } from "../components/stepper/stepper"
import { Table } from "../components/table/table"
import { renderSsrAndHydrate } from "../test-utils/ssr-harness"
import { requireAccessibleName, requireText, requireTextCallback } from "./consumer-text"

describe("consumer-owned text", () => {
  it("rejects missing and blank required text without changing supplied text", () => {
    expect(() => requireAccessibleName(undefined, undefined, "List")).toThrow(
      "List: supply aria-label or aria-labelledby.",
    )
    for (const value of [undefined, null, "", "  ", 42]) {
      expect(() => requireText(value, "action")).toThrow(/action/)
    }
    expect(requireText("  Acción  ", "action")).toBe("  Acción  ")
  })

  it("identifies a blank naming attribute even when the other attribute is valid", () => {
    expect(() => requireAccessibleName(" ", "title", "List")).toThrow(
      "List.aria-label: supply a nonblank consumer-owned string.",
    )
    expect(() => requireAccessibleName("Items", " ", "List")).toThrow(
      "List.aria-labelledby: supply a nonblank consumer-owned string.",
    )
  })

  it("rejects blank existing required Button and Link names", () => {
    expect(() => render(<Button aria-label=" " />)).toThrow(/Button.aria-label/)
    expect(() =>
      render(
        <Link href="#" aria-label=" ">
          Text
        </Link>,
      ),
    ).toThrow(/Link.aria-label/)
  })

  it("validates formatter presence and each result", () => {
    expect(() => requireTextCallback(undefined, "format")).toThrow(/format/)
    const callback = requireTextCallback((value: number) => (value ? "値" : " "), "format")
    expect(callback(1)).toBe("値")
    expect(() => callback(0)).toThrow(/format/)
  })

  it("uses complete Stepper action names without appending or rewriting words", () => {
    render(<Stepper aria-label="数量" incrementLabel="さらに一つ" decrementLabel="一つ減らす" />)
    expect(screen.getByRole("button", { name: "さらに一つ" })).toBeTruthy()
    expect(screen.getByRole("button", { name: "一つ減らす" })).toBeTruthy()
    expect(screen.queryByRole("button", { name: /Increment|Decrement/ })).toBeNull()
  })

  it("rejects a DatePicker without consumer formatting", () => {
    // @ts-expect-error JavaScript callers must receive the same contract failure.
    expect(() => render(<DatePicker aria-label="日付" />)).toThrow(/DatePicker/)
  })

  it("requires only enabled CodeBlock text and preserves empty source", () => {
    const view = render(<CodeBlock filename="空.ts" showCopyButton={false} source="" />)
    expect(screen.getByRole("region", { name: "空.ts" })).toHaveTextContent("")
    expect(screen.queryByRole("button")).toBeNull()
    expect(() =>
      view.rerender(<CodeBlock filename="空.ts" showCopyButton={false} source="" labels={{ code: " " }} />),
    ).not.toThrow()
    // @ts-expect-error Copying needs all three consumer status strings.
    expect(() => render(<CodeBlock filename="空.ts" source="" />)).toThrow(/CodeBlock.labels.copy/)
  })

  it("rejects unnamed loading status and unformatted forced-colors values", () => {
    // @ts-expect-error Loading status is named by the consumer.
    expect(() => render(<Button aria-label="保存" loading />)).toThrow(/Button.loadingLabel/)
    // @ts-expect-error The consumer owns the text fallback.
    expect(() => render(<Gauge label="温度" value={0.5} />)).toThrow(/Gauge/)
  })

  it("requires selection text without asking for unrelated Table features", () => {
    render(
      <Table
        items={[{ id: "a" }]}
        getRowId={(row) => row.id}
        columns={[]}
        selectionMode="multiple"
        getRowLabel={() => "行"}
        labels={{ selection: "選択", selectAll: "全行", selectRow: (row) => `対象 ${row}` }}
      />,
    )
    expect(screen.getByRole("checkbox", { name: "対象 行" })).toBeTruthy()
    expect(screen.getByRole("checkbox", { name: "全行" })).toBeTruthy()
    // @ts-expect-error Enabled selection requires consumer text.
    expect(() => render(<Table items={[1]} getRowId={String} columns={[]} selectionMode="single" />)).toThrow(/Table/)
  })

  it("validates data-dependent Table callbacks and their results", () => {
    expect(() => render(<Table items={[1]} getRowId={String} columns={[]} getChildren={() => []} />)).toThrow(
      /Table.labels|Table.getRowLabel/,
    )
    expect(() =>
      render(
        <Table
          items={[1]}
          getRowId={String}
          columns={[]}
          selectionMode="single"
          getRowLabel={() => " "}
          labels={{ selection: "選択", selectRow: (row) => row }}
        />,
      ),
    ).toThrow(/Table.getRowLabel/)
  })

  it("hydrates caller text and external naming references without a DOM lookup during SSR", () => {
    const result = renderSsrAndHydrate(
      <>
        <span id="consumer-name">人数</span>
        <Stepper aria-labelledby="consumer-name" incrementLabel="追加" decrementLabel="削減" />
      </>,
    )
    expect(result.mismatches).toEqual([])
    expect(result.html).toContain("追加")
    expect(result.html).not.toMatch(/Increment|Decrement/)
    result.unmount()
  })
})
