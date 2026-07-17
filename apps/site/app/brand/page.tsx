import { BasicPage } from "@/components/basic-page"
import { BrandMark } from "@/components/brand-mark"

export default function BrandPage() {
  return <BasicPage eyebrow="Brand" title="Liquidify is independent by design." description="The identity uses an original refraction mark and must never be presented as an Apple product or official port."><div className="link-list"><article><strong><BrandMark className="brand-mark" /> Liquidify</strong><span>Preferred name and symbol lockup.</span><span>Primary</span></article><article><strong>Required disclaimer</strong><span>Liquidify is an independent open-source project inspired by Apple&apos;s Liquid Glass design language. It is not affiliated with or endorsed by Apple Inc.</span><span>Always</span></article></div></BasicPage>
}
