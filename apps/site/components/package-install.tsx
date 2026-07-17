"use client"

import { useState } from "react"

export function PackageInstall({ name = "@liquidify/react" }: { readonly name?: string }) {
  const command = `pnpm add ${name}`
  const [copied, setCopied] = useState(false)

  async function copy() {
    await navigator.clipboard.writeText(command)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1600)
  }

  return (
    <div className="install-command">
      <code>{command}</code>
      <button type="button" onClick={copy} aria-live="polite">
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  )
}
