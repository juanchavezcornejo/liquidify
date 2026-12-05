import { Text } from "@liquidify/react/text"
import { useState } from "react"
import { Link } from "@liquidify/react"
import "@liquidify/react/styles.css"
import "./layout.css"
export default function Example() {
  const [saved, setSaved] = useState(false)
  return (
    <div data-doc-example="link" className="link-example">
      <div className="link-example-row">
        <Link href="#chapter" variant="bordered" aria-label="Read chapter">
          Read chapter
        </Link>
        <Link
          variant="bordered"
          aria-label={saved ? "Saved to reading list" : "Save to reading list"}
          onClick={() => setSaved(true)}
        >
          {saved ? "Saved to reading list" : "Save to reading list"}
        </Link>
      </div>
      <Text as="p" id="chapter">The first control navigates. The second changes application state.</Text>
    </div>
  )
}
