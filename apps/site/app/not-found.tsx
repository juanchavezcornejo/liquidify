import Link from "next/link"
import { SiteHeader } from "@/components/site-header"

export default function NotFound() {
  return <div className="basic-page"><SiteHeader /><main><p className="eyebrow">404</p><h1>This surface is not in the catalog.</h1><p className="lede">Search the documentation or return to the component catalog.</p><Link className="button-link primary" href="/docs/components">Browse components</Link></main></div>
}
