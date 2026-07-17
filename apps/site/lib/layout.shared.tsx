import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared"
import { BrandMark } from "@/components/brand-mark"

export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: (
        <span className="brand-lockup">
          <BrandMark />
          <span>Liquidify</span>
        </span>
      ),
      url: "/",
    },
    links: [
      { text: "Components", url: "/docs/components" },
      { text: "Examples", url: "/examples" },
      { text: "Showcase", url: "/showcase" },
      { text: "Community", url: "/community" },
      { text: "Playground", url: "/playground/" },
      { type: "icon", text: "GitHub", label: "GitHub", icon: "github", url: "https://github.com/juanchavezcornejo/liquidify", external: true },
    ],
  }
}
