/** @type {import('next').NextConfig} */
const nextConfig = {
  // Static export so `next build` emits real prerendered HTML the checker
  // can inspect for the applied CSS/markup without running `next start`.
  output: "export",
  reactStrictMode: true,
}

export default nextConfig
