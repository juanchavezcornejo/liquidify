import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { DocsBody, DocsDescription, DocsPage, DocsTitle } from "fumadocs-ui/page"
import { catalogComponents, getCatalogComponent } from "@/lib/catalog"

interface ComponentPageProps {
  readonly params: Promise<{ slug: string }>
}

export function generateStaticParams() {
  return catalogComponents.flatMap((component) => [
    { slug: component.slug },
    ...component.variantPages.map((variant) => ({ slug: variant.slug })),
  ])
}

export async function generateMetadata({ params }: ComponentPageProps): Promise<Metadata> {
  const { slug } = await params
  const component = getCatalogComponent(slug)
  if (!component) notFound()
  const variant = component.variantPages.find((item) => item.slug === slug)
  const title = variant?.title ?? component.name
  return {
    title,
    description: component.summary,
  }
}

export default async function ComponentPage({ params }: ComponentPageProps) {
  const { slug } = await params
  const component = getCatalogComponent(slug)
  if (!component) notFound()
  const variant = component.variantPages.find((item) => item.slug === slug)
  const title = variant?.title ?? component.name
  const sourceUrl = `https://github.com/juanchavezcornejo/liquidify/blob/main/${component.sourcePath}`

  return (
    <DocsPage toc={[]} editOnGithub={{ owner: "juanchavezcornejo", repo: "liquidify", path: component.docsPath ?? component.specPath ?? component.sourcePath }}>
      <div className="component-title-row">
        <div>
          <span className={`maturity-badge ${component.maturity}`}>{component.maturity}</span>
          <DocsTitle>{title}</DocsTitle>
        </div>
        <div className="component-page-actions">
          <a href={sourceUrl}>Source</a>
          <a href={`/api/components/${slug}.md`}>Markdown</a>
          <a href={`/api/components/${slug}.json`}>JSON</a>
          <a href="/playground/">Storybook</a>
        </div>
      </div>
      <DocsDescription>{component.summary}</DocsDescription>
      <DocsBody>
        {component.maturity === "experimental" ? (
          <aside className="maturity-callout">
            <strong>Experimental</strong>
            <p>This API may change before the next stable release. Pin the package version when evaluating it.</p>
          </aside>
        ) : null}

        {variant ? (
          <aside className="variant-callout">
            <strong>{variant.variant} is a documented {component.name} variant.</strong>
            <p>It is intentionally not published as a separate package export.</p>
          </aside>
        ) : null}

        <h2 id="import">Import</h2>
        <pre><code>{`import { ${component.name} } from "${component.importPath}"`}</code></pre>
        <p>Install the primary package with <code>pnpm add @liquidify/react</code>, then import the shared stylesheet once at your application root.</p>

        <h2 id="example">Example</h2>
        <pre><code>{`import "@liquidify/react/styles.css"\nimport { ${component.name} } from "${component.importPath}"\n\nexport function Example() {\n  return <${component.name} />\n}`}</code></pre>
        <p><Link href="/examples">Open the editable workspace-backed example →</Link></p>

        {component.anatomy.length > 0 ? (
          <>
            <h2 id="anatomy">Anatomy</h2>
            <div className="contract-list">
              {component.anatomy.map((part) => <article key={`${part.name}-${part.description}`}><strong>{part.name}</strong><p>{part.description}</p></article>)}
            </div>
          </>
        ) : null}

        <h2 id="api">API reference</h2>
        {component.props.length > 0 ? (
          <div className="api-table-wrap">
            <table className="api-table">
              <thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead>
              <tbody>
                {component.props.map((prop) => (
                  <tr id={`prop-${prop.name.toLowerCase()}`} key={`${prop.declaredIn}-${prop.name}`}>
                    <td><code>{prop.name}{prop.required ? " *" : ""}</code></td>
                    <td><code>{prop.type}</code></td>
                    <td>{prop.defaultValue ? <code>{prop.defaultValue}</code> : "—"}</td>
                    <td>{prop.description || `Declared in ${prop.declaredIn}.`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p>This component has no component-specific public props in the generated declaration surface.</p>}

        {component.swiftUIMap.length > 0 ? (
          <>
            <h2 id="swiftui-mapping">SwiftUI mapping</h2>
            <p>The mapping is explicit: it describes naming and behavior relationships without claiming framework equivalence.</p>
            <div className="api-table-wrap">
              <table className="api-table">
                <thead><tr><th>SwiftUI</th><th>React</th><th>Relationship</th><th>Notes</th></tr></thead>
                <tbody>{component.swiftUIMap.map((entry) => <tr key={`${entry.swiftUI}-${entry.react}`}><td><code>{entry.swiftUI}</code></td><td><code>{entry.react}</code></td><td>{entry.relationship}</td><td>{entry.notes}</td></tr>)}</tbody>
              </table>
            </div>
          </>
        ) : null}

        {component.keyboard.length > 0 ? (
          <>
            <h2 id="keyboard">Keyboard behavior</h2>
            <div className="contract-list">{component.keyboard.map((entry) => <article key={`${entry.key}-${entry.action}`}><kbd>{entry.key}</kbd><p>{entry.action}</p></article>)}</div>
          </>
        ) : null}

        {component.tokens.length > 0 ? (
          <>
            <h2 id="tokens">Tokens</h2>
            <div className="token-cloud">{component.tokens.map((token) => <code key={token}>{token}</code>)}</div>
          </>
        ) : null}
      </DocsBody>
    </DocsPage>
  )
}
