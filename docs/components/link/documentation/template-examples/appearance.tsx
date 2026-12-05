import { Text } from "@liquidify/react/text"
import { Link, type LinkVariant } from "@liquidify/react"
import "@liquidify/react/styles.css"
import "./layout.css"
const variants: readonly LinkVariant[] = [
  "inline",
  "plain",
  "automatic",
  "bordered",
  "borderedProminent",
  "borderless",
  "glass",
  "glassProminent",
  "translucent",
]
export default function Example() {
  return (
    <div data-doc-example="link" className="link-example link-example-row">
      {variants.map((variant) => (
        <div key={variant} className="link-example-cell">
          <Link tint="indigo" href="#appearance-destination" variant={variant} aria-label={`Open guide, ${variant}`}>
            Open guide
          </Link>
          <Text variant="footnote">{variant}</Text>
        </div>
      ))}
      <Text as="p" id="appearance-destination">Every control here is a native anchor.</Text>
    </div>
  )
}
