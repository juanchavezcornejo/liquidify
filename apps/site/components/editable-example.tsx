"use client"

import {
  SandpackCodeEditor,
  SandpackConsole,
  SandpackLayout,
  SandpackPreview,
  SandpackProvider,
} from "@codesandbox/sandpack-react"
import type { SandpackFiles } from "@/lib/sandpack-bundle"

const appCode = `import { useState } from "react";
import { Button } from "@liquidify/react";
import "@liquidify/react/styles.css";
import "./styles.css";

export default function App() {
  const [count, setCount] = useState(0);

  return (
    <main>
      <p>Pressed {count} {count === 1 ? "time" : "times"}</p>
      <Button variant="glassProminent" tint="blue" onClick={() => setCount(count + 1)}>
        Try Liquidify
      </Button>
    </main>
  );
}`

const exampleStyles = `body {
  min-height: 100vh;
  margin: 0;
  display: grid;
  place-items: center;
  color: #111318;
  font-family: Inter, ui-sans-serif, system-ui, sans-serif;
  background:
    radial-gradient(circle at 20% 20%, #83bfff, transparent 35%),
    radial-gradient(circle at 80% 75%, #bdadff, transparent 38%),
    #eaf2fb;
}

main {
  display: grid;
  justify-items: center;
  gap: 1rem;
  padding: 2.5rem;
  border-radius: 1.5rem;
  background: rgb(255 255 255 / 38%);
  box-shadow: inset 0 1px rgb(255 255 255 / 75%);
  backdrop-filter: blur(24px) saturate(1.2);
}`

interface EditableExampleProps {
  readonly packageFiles: SandpackFiles
}

export function EditableExample({ packageFiles }: EditableExampleProps) {
  return (
    <section className="editable-example" aria-labelledby="editable-example-title">
      <div className="editable-example-heading">
        <div>
          <p className="eyebrow">Live editor</p>
          <h2 id="editable-example-title">Change the code. Keep the real package.</h2>
        </div>
        <p>The virtual dependency is generated from this checkout, so the preview does not wait for an npm release.</p>
      </div>
      <SandpackProvider
        template="react"
        theme="auto"
        files={{
          ...packageFiles,
          "/App.js": appCode,
          "/styles.css": exampleStyles,
        }}
        customSetup={{
          entry: "/index.js",
          dependencies: { react: "19.2.0", "react-dom": "19.2.0" },
        }}
        options={{ activeFile: "/App.js", visibleFiles: ["/App.js", "/styles.css"] }}
      >
        <SandpackLayout>
          <SandpackCodeEditor showTabs showLineNumbers wrapContent />
          <SandpackPreview showOpenInCodeSandbox={false} showRefreshButton />
        </SandpackLayout>
        <SandpackConsole standalone showHeader />
      </SandpackProvider>
    </section>
  )
}
