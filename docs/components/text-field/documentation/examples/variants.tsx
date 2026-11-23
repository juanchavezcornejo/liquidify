import { TextField } from "@liquidify/react"

export default function Example() {
  return (
    <div data-doc-example className="example-grid">
      {(["automatic", "plain", "rounded", "prominent"] as const).map(
        (variant) => (
          <div className="example-field" key={variant}>
            <label htmlFor={`field-${variant}`}>{variant}</label>
            <TextField
              id={`field-${variant}`}
              variant={variant}
              defaultValue="Alex Morgan"
            />
          </div>
        ),
      )}
    </div>
  )
}
