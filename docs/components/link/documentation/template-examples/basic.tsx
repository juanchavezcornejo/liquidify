import { Link, Text } from "@liquidify/react"
import "@liquidify/react/styles.css"
import "./layout.css"
export default function Example() {
  return (
    <div data-doc-example="link" className="link-example">
      <Text>
        Read the{" "}
        <Link tint="indigo" href="#reading-details" aria-label="reading details">
          reading details
        </Link>{" "}
        before you continue.
      </Text>
      <Text as="p" id="reading-details">Keep the destination label specific enough to make sense in a list of links.</Text>
    </div>
  )
}
