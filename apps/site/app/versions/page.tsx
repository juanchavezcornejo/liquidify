import { BasicPage } from "@/components/basic-page"

export default function VersionsPage() {
  return <BasicPage eyebrow="Versions" title="Documentation that follows the API." description="The current docs track the latest development line. Immutable minor-version snapshots begin with the first public pre-1.0 release."><div className="link-list"><article><strong>Current</strong><span>Development documentation for the monorepo main branch.</span><span>Latest</span></article><article><strong>Version policy</strong><span>Minor snapshots before 1.0; major snapshots after 1.0 unless compatibility requires more.</span><span>Planned</span></article></div></BasicPage>
}
