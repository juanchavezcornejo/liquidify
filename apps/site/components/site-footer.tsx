import Link from "next/link"

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div>
        <p className="footer-name">Liquidify</p>
        <p>An independent open-source project inspired by Apple&apos;s Liquid Glass design language.</p>
      </div>
      <div className="footer-links">
        <Link href="/docs">Documentation</Link>
        <Link href="/community">Community</Link>
        <Link href="/license">License</Link>
        <Link href="/brand">Brand</Link>
        <a href="https://github.com/juanchavezcornejo/liquidify">GitHub</a>
      </div>
      <p className="footer-disclaimer">Liquidify is not affiliated with or endorsed by Apple Inc.</p>
    </footer>
  )
}
