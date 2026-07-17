import Link from "next/link"
import { MaterialWorkbench } from "@/components/material-workbench"
import { PackageInstall } from "@/components/package-install"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"

const components = ["Button", "Toggle", "Dialog", "Tabs"]

export default function HomePage() {
  return (
    <div className="site-shell">
      <SiteHeader />
      <main>
        <section className="hero">
          <div>
            <p className="eyebrow">@liquidify/react · experimental</p>
            <h1>Liquid Glass controls, built for React.</h1>
            <p className="hero-copy">Accessible, token-driven components with a real CSS and SVG material engine—designed for application teams that need more than a visual effect.</p>
            <div className="hero-actions">
              <PackageInstall />
              <Link className="button-link primary" href="/docs/getting-started">Get started</Link>
            </div>
          </div>
          <MaterialWorkbench />
        </section>

        <section className="proof-grid" aria-label="Library principles">
          <article className="proof-card"><p>01 · React APIs</p><h2>Built as controls, not screenshots.</h2><p>Controlled state, composition, refs, forms, and server rendering are part of the contract.</p></article>
          <article className="proof-card"><p>02 · Material engine</p><h2>CSS and SVG. No canvas capture.</h2><p>Refraction, frost, tint, and specular layers adapt to the content behind them.</p></article>
          <article className="proof-card"><p>03 · Generated docs</p><h2>One API truth from source to site.</h2><p>Exports, props, specs, examples, and SwiftUI mappings are checked together.</p></article>
        </section>

        <section className="section-block">
          <div className="section-heading"><h2>Start with React. Go deeper when needed.</h2><p>The main package is the shortest route to production controls. Glass, token, and motion packages remain independently useful for design-system teams.</p></div>
          <div className="package-grid">
            <Link href="/docs/packages/react" className="package-card primary-package"><p className="package-name">@liquidify/react</p><h3>Components</h3><p>The primary package. Accessible React controls with aggregate and per-component imports.</p></Link>
            <Link href="/docs/packages/glass" className="package-card"><p className="package-name">@liquidify/glass</p><h3>Material</h3><p>Providers and low-level glass primitives.</p></Link>
            <Link href="/docs/packages/tokens" className="package-card"><p className="package-name">@liquidify/tokens</p><h3>Tokens</h3><p>CSS variables, JSON, and Tailwind preset.</p></Link>
            <Link href="/docs/packages/motion" className="package-card"><p className="package-name">@liquidify/motion</p><h3>Motion</h3><p>Springs and deterministic scheduling.</p></Link>
          </div>
        </section>

        <section className="section-block">
          <div className="section-heading"><h2>A catalog that explains the contract.</h2><p>Every page pairs editable examples with generated API facts, accessible behavior, and explicit SwiftUI-to-React mappings.</p></div>
          <div className="component-grid">
            {components.map((name) => <Link key={name} href={`/docs/components/${name.toLowerCase()}`} className="component-card"><span className="status-pill">Available</span><div><h3>{name}</h3><p>Examples, API, composition, and keyboard behavior.</p></div></Link>)}
          </div>
        </section>

        <section className="closing-cta">
          <p className="eyebrow">Vite · Next.js · React Router · Astro</p>
          <h2>Bring a material system to the interfaces you already build.</h2>
          <p>Install with pnpm, import one stylesheet, and start with the component you need.</p>
          <Link className="button-link" href="/docs/getting-started/installation">Read installation guide</Link>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
