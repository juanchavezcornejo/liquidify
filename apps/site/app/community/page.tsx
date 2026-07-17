import { BasicPage } from "@/components/basic-page"

const links = [
  ["Ask a question", "Use GitHub Discussions for implementation and design-system questions.", "https://github.com/juanchavezcornejo/liquidify/discussions"],
  ["Report a bug", "Open a focused issue with a reproduction and browser details.", "https://github.com/juanchavezcornejo/liquidify/issues/new"],
  ["Contribute", "Read the local setup and contribution workflow.", "/docs/community/contributing"],
  ["Sponsor", "Support continued open-source work through GitHub Sponsors.", "https://github.com/sponsors/juanchavezcornejo"],
] as const

export default function CommunityPage() {
  return <BasicPage eyebrow="Community" title="Build the library with us." description="Questions, fixes, examples, and production feedback all have a clear place."><div className="link-list">{links.map(([title, text, href]) => <a key={title} href={href}><strong>{title}</strong><span>{text}</span><span>Open →</span></a>)}</div></BasicPage>
}
