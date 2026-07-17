import { getCatalogComponent } from "@/lib/catalog"

export const dynamic = "force-static"

export function generateStaticParams() {
  return []
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string[] }> },
) {
  const { slug: segments } = await context.params
  const requestedSlug = segments.join("/")
  const markdown = requestedSlug.endsWith(".md")
  const suffix = markdown ? ".md" : requestedSlug.endsWith(".json") ? ".json" : ""
  const slug = suffix ? requestedSlug.slice(0, -suffix.length) : requestedSlug
  const component = getCatalogComponent(slug)

  if (!component) {
    return Response.json(
      { error: "Component not found", slug },
      { status: 404 },
    )
  }

  if (markdown) {
    const props = component.props.map((prop) => `- \`${prop.name}\`: \`${prop.type}\`${prop.required ? " (required)" : ""}${prop.defaultValue ? `; default \`${prop.defaultValue}\`` : ""}. ${prop.description}`).join("\n")
    const mapping = component.swiftUIMap.map((entry) => `- \`${entry.swiftUI}\` → \`${entry.react}\` (${entry.relationship}): ${entry.notes}`).join("\n")
    const body = `# ${component.name}\n\n**Maturity:** ${component.maturity}\n\n${component.summary}\n\n## Import\n\n\`\`\`tsx\nimport { ${component.name} } from "${component.importPath}"\n\`\`\`\n\n## Props\n\n${props || "No component-specific props."}\n\n## SwiftUI mapping\n\n${mapping || "No direct mapping documented."}\n`
    return new Response(body, {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
      },
    })
  }

  return Response.json(component, {
    headers: {
      "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
    },
  })
}
