import { source } from "@/lib/source"
import { catalogComponents } from "@/lib/catalog"

export const revalidate = false

export async function GET() {
  const pages = await Promise.all(source.getPages().map(async (page) => `# ${page.data.title} (${page.url})\n\n${await page.data.getText("processed")}`))
  const components = catalogComponents.map((component) => {
    const props = component.props.map((prop) => `- ${prop.name}${prop.required ? " (required)" : ""}: ${prop.type}${prop.defaultValue ? `; default ${prop.defaultValue}` : ""}. ${prop.description}`).join("\n")
    const mapping = component.swiftUIMap.map((entry) => `- ${entry.swiftUI} -> ${entry.react} (${entry.relationship}): ${entry.notes}`).join("\n")
    return `# ${component.name} (/docs/components/${component.slug})\n\nMaturity: ${component.maturity}\n\n${component.summary}\n\nImport: ${component.importPath}\n\n## Props\n\n${props || "No component-specific props."}\n\n## SwiftUI mapping\n\n${mapping || "No direct mapping documented."}`
  })
  return new Response([...pages, ...components].join("\n\n---\n\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } })
}
