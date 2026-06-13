import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { App } from "./App"
// The token CSS variables + the glass stylesheet (load once at the root).
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"

const root = document.getElementById("root")
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
