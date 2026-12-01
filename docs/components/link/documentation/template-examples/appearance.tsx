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
          <span className="link-example-variant">{variant}</span>
        </div>
      ))}
      <p id="appearance-destination">Every control here is a native anchor.</p>
    </div>
  )
}
