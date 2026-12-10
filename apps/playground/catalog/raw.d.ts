declare module "*?raw" {
  const source: string
  export default source
}
declare module "virtual:liquidify-mcp-recordings" {
  export type McpRecordings = Record<
    "components" | "contracts" | "examples" | "packages" | "tokens" | "docs",
    { tool: string; input: Record<string, unknown>; result: { data: unknown } }[]
  >
  const loadRecordings: () => Promise<McpRecordings>
  export default loadRecordings
}
