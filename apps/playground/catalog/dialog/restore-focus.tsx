"use client"

import { Button, Dialog } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"

export default function ReviewInvoices() {
  const [invoice, setInvoice] = useState<string | null>(null)
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--lq-space-8)" }}>
      {["June", "July"].map((month) => (
        <Button key={month} aria-label={`Review ${month} invoice`} onClick={() => setInvoice(month)}>
          Review {month} invoice
        </Button>
      ))}
      <Dialog
        title={`Review ${invoice ?? ""} invoice`}
        description="Payment is scheduled for the last business day."
        open={invoice !== null}
        onOpenChange={(open) => {
          if (!open) setInvoice(null)
        }}
        actions={[{ id: "close", label: "Close invoice", role: "cancel" }]}
      />
    </div>
  )
}
