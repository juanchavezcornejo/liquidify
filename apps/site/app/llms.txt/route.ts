import { llms } from "fumadocs-core/source"
import { catalogComponents } from "@/lib/catalog"
import { source } from "@/lib/source"

export const revalidate = false

export function GET() {
  const componentIndex = catalogComponents
    .map((component) => `- [${component.name}](https://liquidify.dev/docs/components/${component.slug}): ${component.summary}`)
    .join("\n")
  const content = `${llms(source).index()}\n\n## Generated component API\n\n${componentIndex}\n`
  return new Response(content, { headers: { "Content-Type": "text/plain; charset=utf-8" } })
}
