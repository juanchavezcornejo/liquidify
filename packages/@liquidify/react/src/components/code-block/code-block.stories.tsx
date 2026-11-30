"use client"
import type { Meta, StoryObj } from "@storybook/react"
import { StoryBlock } from "../../story-kit"
import { CodeBlock } from "./code-block"

const meta = {
  title: "Composed/CodeBlock",
  args: {
    labels: { copy: "Copy", copied: "Copied", copyFailed: "Copy failed", code: "Code" },
    source: "const answer = 42;",
  },
  component: CodeBlock,
} satisfies Meta<typeof CodeBlock>
export default meta
export const Default: StoryObj<typeof meta> = {
  render: () => (
    <StoryBlock title="Content" details="Compose semantic content with native attributes and library presentation.">
      <CodeBlock
        labels={{ copy: "Copy", copied: "Copied", copyFailed: "Copy failed", code: "Code" }}
        source={"const answer = 42;\n"}
        filename="answer.ts"
      />
    </StoryBlock>
  ),
}

/** Expanded feedback demonstrates wrapping without changing the original source. */
export const Responsive: StoryObj<typeof meta> = {
  args: {
    labels: {
      copy: "Copiar este fragmento de código al portapapeles",
      copied: "El fragmento de código se ha copiado al portapapeles",
      copyFailed: "No se ha podido copiar este fragmento de código al portapapeles",
      code: "Código",
    },
  },
  render: (args) => (
    <div data-code-block-responsive-fixture="">
      <CodeBlock
        source={`\tconst value = "שלום مرحبا";\r\n${"long_source_".repeat(80)}\n`}
        filename="source.ts"
        languageLabel="TypeScript"
        actions={<button type="button">Header action</button>}
        footer="Fin del ejemplo"
        labels={{
          copy: args.labels?.copy ?? "Copy",
          copied: args.labels?.copied ?? "Copied",
          copyFailed: args.labels?.copyFailed ?? "Copy failed",
          code: args.labels?.code ?? "Code",
        }}
      />
      <CodeBlock
        labels={{ copy: "Copy", copied: "Copied", copyFailed: "Copy failed", code: "Code" }}
        source="const answer = 42;\n"
        showCopyButton={false}
      />
    </div>
  ),
}
