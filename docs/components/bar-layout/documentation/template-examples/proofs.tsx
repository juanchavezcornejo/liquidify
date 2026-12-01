import { useState } from "react"
import { BarLayout } from "@liquidify/react/bar-layout"
import { Button } from "@liquidify/react/button"
import "@liquidify/react/styles.css"
import "./layout.css"

const proofs = ["Harbor", "Breakwater", "Lighthouse", "Headland"]

export default function ReviewProofs() {
  const [index, setIndex] = useState(0)

  return (
    <div data-doc-example className="proof-review">
      <BarLayout
        role="group"
        aria-label="Review proofs"
        start={
          <Button aria-label="Previous proof" disabled={index === 0} onClick={() => setIndex(index - 1)}>
            Previous
          </Button>
        }
        center={<strong className="proof-count">{index + 1} of {proofs.length}</strong>}
        end={
          <Button aria-label="Next proof" disabled={index === proofs.length - 1} onClick={() => setIndex(index + 1)}>
            Next
          </Button>
        }
      />
      <p role="status">Proof {index + 1} · {proofs[index]}</p>
    </div>
  )
}
