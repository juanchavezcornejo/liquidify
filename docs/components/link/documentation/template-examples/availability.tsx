import { Text } from "@liquidify/react/text"
import { useState } from "react"
import { Link } from "@liquidify/react"
import "@liquidify/react/styles.css"
import "./layout.css"
export default function Example() {
  const [count, setCount] = useState(0)
  return (
    <div data-doc-example="link" className="link-example">
      <div className="link-example-row">
        <Link
          href="#availability-destination"
          aria-label="Unavailable guide"
          aria-describedby="availability-reason"
          disabled
        >
          Unavailable guide
        </Link>
        <Link variant="bordered" aria-label="Unavailable action" disabled>
          Unavailable action
        </Link>
        <Link
          href="#availability-destination"
          variant="bordered"
          aria-label="Preview navigation request"
          onClick={(event) => {
            event.preventDefault()
            setCount((value) => value + 1)
          }}
        >
          Preview navigation request
        </Link>
      </div>
      <Text as="p" id="availability-reason">The guide becomes available after editorial review.</Text>
      <Text as="p" role="status">Cancelled navigation requests: {count}</Text>
      <Text as="p" id="availability-destination">preventDefault cancels the browser navigation for that activation.</Text>
    </div>
  )
}
