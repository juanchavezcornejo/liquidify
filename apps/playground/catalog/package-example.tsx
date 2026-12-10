import type { ComponentType } from "react"
import { CatalogExample } from "./CatalogExample"

/** Include the story's authored props when a module powers multiple examples. */
export function packageExample<Props extends object>(
  Example: ComponentType<Props>,
  source: string,
  guide: string,
  prompt: string,
  defaults: Props,
) {
  const authored = Object.keys(defaults).length
    ? source.replace("export default function ", "const AuthoredExample = function ") +
      `\nexport default function App() {\n  return <AuthoredExample {...${JSON.stringify(defaults)}} />\n}\n`
    : source
  return (args: Partial<Props>) => (
    <CatalogExample wrapSource source={authored} guide={guide} prompt={prompt}>
      <Example {...defaults} {...args} />
    </CatalogExample>
  )
}
