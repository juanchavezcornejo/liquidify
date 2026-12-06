declare module "*?raw" {
  const source: string
  export default source
}
declare module "virtual:liquidify-mcp-recordings" {
  const recordings: Record<
    "components" | "contracts" | "examples" | "packages" | "tokens" | "docs",
    { tool: string; input: Record<string, unknown>; result: { data: unknown } }[]
  >
  export default recordings
}
