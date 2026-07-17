import type { Metadata } from "next"
import { GeistMono } from "geist/font/mono"
import { GeistSans } from "geist/font/sans"
import { RootProvider } from "fumadocs-ui/provider/next"
import type { ReactNode } from "react"
import "@liquidify/react/styles.css"
import "./global.css"

export const metadata: Metadata = {
  metadataBase: new URL("https://liquidify.dev"),
  title: {
    default: "Liquidify — Liquid Glass components for React",
    template: "%s · Liquidify",
  },
  description: "Accessible, token-driven React components inspired by Apple's Liquid Glass design language.",
  applicationName: "Liquidify",
  openGraph: {
    type: "website",
    siteName: "Liquidify",
    title: "Liquidify — Liquid Glass components for React",
    description: "Accessible, token-driven React components inspired by Apple's Liquid Glass design language.",
    url: "https://liquidify.dev",
  },
  twitter: { card: "summary_large_image" },
}

export default function RootLayout({ children }: { readonly children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>
        <RootProvider>{children}</RootProvider>
      </body>
    </html>
  )
}
