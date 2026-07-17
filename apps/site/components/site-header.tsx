import Link from "next/link"
import { BrandMark } from "./brand-mark"

const links = [
  ["Docs", "/docs"],
  ["Components", "/docs/components"],
  ["Examples", "/examples"],
  ["Showcase", "/showcase"],
  ["Community", "/community"],
  ["Playground", "/playground/"],
] as const

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link href="/" className="brand-lockup" aria-label="Liquidify home">
        <BrandMark />
        <span>Liquidify</span>
      </Link>
      <nav aria-label="Main navigation">
        {links.map(([label, href]) => (
          <Link key={href} href={href}>{label}</Link>
        ))}
      </nav>
      <a className="header-github" href="https://github.com/juanchavezcornejo/liquidify">GitHub</a>
    </header>
  )
}
