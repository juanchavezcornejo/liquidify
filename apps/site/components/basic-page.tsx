import type { ReactNode } from "react"
import { SiteFooter } from "./site-footer"
import { SiteHeader } from "./site-header"

export function BasicPage({ eyebrow, title, description, children }: { readonly eyebrow: string; readonly title: string; readonly description: string; readonly children?: ReactNode }) {
  return (
    <div className="basic-page site-shell">
      <SiteHeader />
      <main>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="lede">{description}</p>
        {children}
      </main>
      <SiteFooter />
    </div>
  )
}
