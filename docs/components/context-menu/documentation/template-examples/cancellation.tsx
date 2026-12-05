import { Heading } from "@liquidify/react/heading"
import { Text } from "@liquidify/react/text"
import { useState } from "react"
import { ContextMenu } from "@liquidify/react/context-menu"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./preview.css"
export default function Example() {
  const [saved, setSaved] = useState(false)
  return (
    <div className="context-example" data-doc-example data-preview="overlay">
      <ContextMenu
        aria-label="Reading actions"
        items={[
          {
            id: "save",
            label: saved ? "Saved to reading list" : "Save to reading list",
            onClick: (event) => {
              event.preventDefault()
              setSaved(true)
            },
          },
          { id: "close", label: "Done" },
        ]}
      >
        <article className="context-card">
          <Heading as="h3">A quieter coastline</Heading>
          <Text as="p">A five-minute read</Text>
        </article>
      </ContextMenu>
      <Text as="p" role="status">
        {saved
          ? "Added to your reading list; choose Done to close."
          : "Save keeps the actions open."}
      </Text>
    </div>
  )
}
