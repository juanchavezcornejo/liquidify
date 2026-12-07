import { CodeBlock, DisclosureGroup, Heading, Link, Text } from "@liquidify/react"
import type { Decorator } from "@storybook/react"
import { createContext, type ReactNode, useContext } from "react"
import "./catalog.css"

const CatalogPageTitle = createContext("")

export const withCatalogPageTitle: Decorator = (Story, { title, name }) => (
  <CatalogPageTitle.Provider value={`${title.split("/").at(-1)} · ${name}`}>
    <Story />
  </CatalogPageTitle.Provider>
)

interface CatalogExampleProps {
  children: ReactNode
  guide: string
  prompt: string
  source?: string
  wrapSource?: boolean
}

export function CatalogExample({ children, guide, prompt, source, wrapSource }: CatalogExampleProps) {
  const pageTitle = useContext(CatalogPageTitle)

  return (
    <main className="lq-catalog-example">
      <Heading as="h1">
        <Link href={guide} target="_blank" aria-label={pageTitle}>
          {pageTitle}
        </Link>
      </Heading>
      <Text as="p" variant="body">
        {prompt}
      </Text>
      <section aria-label="Live example">{children}</section>
      {source && (
        <DisclosureGroup label="React source">
          <CodeBlock
            data-wrap-code={wrapSource ? "" : undefined}
            source={source}
            language="tsx"
            filename="Example.tsx"
            languageLabel="Authored defaults"
            labels={{ copy: "Copy code", copied: "Copied", copyFailed: "Copy failed" }}
          />
        </DisclosureGroup>
      )}
    </main>
  )
}
