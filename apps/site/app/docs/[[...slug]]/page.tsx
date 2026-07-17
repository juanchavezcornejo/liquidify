import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { DocsBody, DocsDescription, DocsPage, DocsTitle } from "fumadocs-ui/page"
import { getMDXComponents } from "@/components/mdx"
import { source } from "@/lib/source"

export default async function Page({ params }: { readonly params: Promise<{ slug?: string[] }> }) {
  const { slug } = await params
  const page = source.getPage(slug)
  if (!page) notFound()
  const Body = page.data.body

  return (
    <DocsPage toc={page.data.toc} full={page.data.full} editOnGithub={{ owner: "juanchavezcornejo", repo: "liquidify", path: `apps/site/content/docs/${page.path}` }}>
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription>{page.data.description}</DocsDescription>
      <DocsBody><Body components={getMDXComponents()} /></DocsBody>
    </DocsPage>
  )
}

export function generateStaticParams() { return source.generateParams() }

export async function generateMetadata({ params }: { readonly params: Promise<{ slug?: string[] }> }): Promise<Metadata> {
  const { slug } = await params
  const page = source.getPage(slug)
  if (!page) notFound()
  return { title: page.data.title, description: page.data.description }
}
