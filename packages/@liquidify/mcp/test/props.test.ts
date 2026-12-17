import ts from "typescript-classic"
import { describe, expect, it } from "vitest"
import { propsForSymbol } from "../../../../scripts/metadata/catalog-props.mjs"

function extract(source: string, name = "Props") {
  const path = "/fixture/packages/@liquidify/react/component.ts"
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true)
  const host = ts.createCompilerHost({})
  host.getSourceFile = (name) => (name === path ? file : undefined)
  host.writeFile = () => {}
  const program = ts.createProgram([path], { strict: true, noLib: true }, host)
  const checker = program.getTypeChecker()
  const moduleSymbol = checker.getSymbolAtLocation(file)
  if (!moduleSymbol) throw new Error("Missing fixture module")
  const symbol = checker.getExportsOfModule(moduleSymbol).find((item) => item.name === name)
  return propsForSymbol(checker, symbol, (path) => path.replace("/fixture/", ""))
}

describe("catalog prop extraction", () => {
  it("includes branch-only and inherited props, excludes never, and keeps conditional requiredness", () => {
    const props = extract(`
      interface Base { shared: boolean }
      interface Semantic extends Base { children?: string; items?: never; impossible?: never }
      interface Data extends Base { children?: never; items: string; impossible: never;
      /** Sort seed. @defaultValue [] */ sort?: string }
      export type Props = Semantic | Data
    `)
    expect(props.map((prop) => prop.name)).toEqual(["children", "items", "shared", "sort"])
    expect(props.find((prop) => prop.name === "shared")).toMatchObject({ required: true })
    expect(props.find((prop) => prop.name === "shared")?.branches).toBeUndefined()
    expect(props.find((prop) => prop.name === "items")).toMatchObject({
      required: false,
      type: "string",
      branches: [{ name: "Data", required: true }],
    })
    expect(props.find((prop) => prop.name === "sort")).toMatchObject({
      description: "Sort seed.",
      branches: [{ name: "Data", defaultValue: "[]" }],
    })
  })

  it("retains callback types, defaults, and descriptions independently across branches", () => {
    const props = extract(`
      interface Single { mode: "single";
      /** One ID. @defaultValue null */ value?: string | null; onChange: (next: string | null) => void }
      interface Many { mode: "multiple";
      /** Many IDs. @defaultValue [] */ value?: number; onChange?: (next: number) => void }
      export type Props = Single | Many
    `)
    const value = props.find((prop) => prop.name === "value")
    if (!value) throw new Error("Missing value prop")
    expect(value.defaultValue).toBeUndefined()
    expect(value.branches?.map((branch) => [branch.type, branch.defaultValue, branch.description])).toEqual([
      ["string | null | undefined", "null", "One ID."],
      ["number | undefined", "[]", "Many IDs."],
    ])
    expect(props.find((prop) => prop.name === "onChange")).toMatchObject({
      required: false,
      type: "((next: string | null) => void) | (((next: number) => void) | undefined)",
    })
  })

  it("resolves intersections containing unions and generic substitutions", () => {
    const props = extract(`
      interface Common<T> { record: T }
      type State = { value: string; defaultValue?: never } | { value?: never; defaultValue?: string }
      export type Props = Common<number> & State
    `)
    expect(props.find((prop) => prop.name === "record")).toMatchObject({ type: "number", required: true })
    expect(props.find((prop) => prop.name === "value")).toMatchObject({ type: "string", required: false })
    expect(props.find((prop) => prop.name === "defaultValue")?.branches).toHaveLength(1)
  })

  it("omits impossible intersected forms and deduplicates independent mapped state axes", () => {
    const props = extract(`
      type Pick<T, K extends keyof T> = { [P in K]: T[P] }
      type Exclude<T, U> = T extends U ? never : T
      type Omit<T, K extends keyof T> = Pick<T, Exclude<keyof T, K>>
      type Readonly<T> = { readonly [P in keyof T]: T[P] }
      type Exclusive<P, V extends keyof P, D extends keyof P> = P extends unknown ? Omit<P, V | D> & (Readonly<Pick<P, V>> & { [K in D]?: never } | { [K in V]?: never } & Readonly<Pick<P, D>>) : never
      interface SingleProps { mode: "single"; common: boolean; value?: string; defaultValue?: string; sort?: number; defaultSort?: number }
      interface ManyProps { mode: "many"; common: boolean; value?: number; defaultValue?: number; sort?: number; defaultSort?: number }
      type Form = SingleProps | ManyProps
      export type Props = Exclusive<Form, "value", "defaultValue"> & Exclusive<Form, "sort", "defaultSort">
    `)
    expect(props.find((prop) => prop.name === "common")).toMatchObject({ required: true })
    expect(props.find((prop) => prop.name === "common")?.branches).toBeUndefined()
    const value = props.find((prop) => prop.name === "value")
    if (!value) throw new Error("Missing value prop")
    expect(value.branches).toHaveLength(2)
    expect(value.branches?.every((branch) => !branch.name.includes("Omit<") && branch.type !== "undefined")).toBe(true)
    expect(value.branches?.map((branch) => branch.name)).toEqual([
      'mode: "single" (without defaultValue)',
      'mode: "many" (without defaultValue)',
    ])
  })
})

describe("exported callable contracts", () => {
  it("reads every overload instead of an incomplete Props alias", () => {
    const props = extract(
      `
      export interface Props { nativeOnly?: string }
      export declare function Component(props: { mode: "native"; onClick?: () => void }): unknown
      export declare function Component(props: { mode: "anchor"; href: string }): unknown
    `,
      "Component",
    )
    expect(props.find((p) => p.name === "href")).toMatchObject({
      required: false,
      branches: [{ name: 'mode: "anchor"', required: true }],
    })
    expect(props.some((p) => p.name === "nativeOnly")).toBe(false)
  })
  it("preserves refs on forward-ref-like callable interfaces", () => {
    const props = extract(
      `
      interface Forwarded<P> { (props: P & { ref?: (node: {tag: "input"}) => void }): unknown }
      export declare const Component: Forwarded<{label: string}>
    `,
      "Component",
    )
    expect(props.find((p) => p.name === "label")).toMatchObject({ required: true, type: "string" })
    expect(props.find((p) => p.name === "ref")?.type).toContain('tag: "input"')
  })
})
