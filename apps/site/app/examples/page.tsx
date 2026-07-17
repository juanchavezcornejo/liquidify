import Link from "next/link"
import { BasicPage } from "@/components/basic-page"
import { EditableExample } from "@/components/editable-example"
import { getButtonSandpackFiles } from "@/lib/sandpack-bundle"

const examples = [
  ["Settings panel", "Providers, labels, toggles, and grouped controls."],
  ["Command dialog", "A composed dialog with text fields and action roles."],
  ["Filtering toolbar", "Search, picker, and segmented navigation working together."],
] as const

export default async function ExamplesPage() {
  const packageFiles = await getButtonSandpackFiles()

  return <BasicPage eyebrow="Examples" title="Patterns built from the real components." description="Runnable examples show how Liquidify controls behave together in application-shaped interfaces."><EditableExample packageFiles={packageFiles} /><div className="link-list">{examples.map(([title, text]) => <Link href="/docs/examples" key={title}><strong>{title}</strong><span>{text}</span><span>View recipe →</span></Link>)}</div></BasicPage>
}
