// Run in Node at Storybook build time. Only the verified responses reach the browser.
import { queryCatalog } from "@liquidify/mcp/catalog"
import { loadCatalog } from "@liquidify/mcp/server"

const catalog = await loadCatalog({ bundled: true })
const requests = {
  components: ["button", "dialog"].map(query => ["list_components", {query,limit:2}]),
  contracts: ["button", "dialog"].map(slug => ["get_component", {slug}]),
  examples: ["button", "form"].map(id => ["get_example", {id}]),
  packages: ["glass", "motion"].map(pkg => ["get_package", {name:"@liquidify/"+pkg,limit:3}]),
  tokens: ["radius","space"].map(query => ["get_tokens", {query,limit:3}]),
  docs: [["search_docs",{query:"Build with Liquidify",limit:2}],["get_doc",{id:"getting-started"}]],
}
const recordings = Object.fromEntries(Object.entries(requests).map(([section, pairs]) => [
  section, pairs.map(([tool,input]) => {
    const result = queryCatalog(catalog,tool,input)
    if (result.data.total === 0) throw new Error(`No examples for ${tool} ${JSON.stringify(input)}`)
    return {tool,input,result}
  })
]))
// The walkthrough illustrates the first release while local builds use a placeholder.
process.stdout.write(JSON.stringify(recordings, (key, value) =>
  key === "version" && value === "0.0.0" ? "0.1.0" : value,
))
