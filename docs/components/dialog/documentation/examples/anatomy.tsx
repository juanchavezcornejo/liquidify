import { Dialog } from "@liquidify/react"

export default function Example() {
  return (
    <div data-doc-example data-preview="overlay">
      <p>Dialog content example</p>
      <Dialog
        defaultOpen
        title="Discard your changes?"
        description="Your unsaved changes will be lost."
        actions={[
          { id: "keep", label: "Keep editing", role: "cancel" },
          { id: "discard", label: "Discard changes", role: "destructive" },
        ]}
      />
    </div>
  )
}
