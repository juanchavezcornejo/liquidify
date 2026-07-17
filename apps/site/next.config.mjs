import { createMDX } from "fumadocs-mdx/next"

/** @type {import("next").NextConfig} */
const config = {
  reactStrictMode: true,
  transpilePackages: [
    "@liquidify/react",
    "@liquidify/glass",
    "@liquidify/tokens",
    "@liquidify/motion",
  ],
  async redirects() {
    return [
      { source: "/guide/:path*", destination: "/docs/getting-started/:path*", permanent: true },
      { source: "/components/:slug", destination: "/docs/components/:slug", permanent: true },
    ]
  },
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/playground", destination: "/playground/index.html" },
      ],
    }
  },
}

export default createMDX()(config)
