import { BasicPage } from "@/components/basic-page"

const routes = [
  ["llms.txt", "/llms.txt"], ["Full documentation corpus", "/llms-full.txt"], ["Component catalog JSON", "/api/catalog.json"], ["MCP endpoint", "/api/mcp"],
] as const

export default function AIPage() {
  return <BasicPage eyebrow="AI resources" title="Documentation made for agents, too." description="Liquidify publishes the same generated component contract through human pages, Markdown, JSON, and a read-only MCP server."><div className="link-list">{routes.map(([title, href]) => <a key={href} href={href}><strong>{title}</strong><span>{href}</span><span>Open →</span></a>)}</div></BasicPage>
}
