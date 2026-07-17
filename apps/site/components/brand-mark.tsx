export function BrandMark({ className = "brand-mark" }: { readonly className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" role="img" aria-label="Liquidify">
      <defs>
        <linearGradient id="liquidify-mark-a" x1="5" y1="3" x2="27" y2="29" gradientUnits="userSpaceOnUse">
          <stop stopColor="#0A84FF" />
          <stop offset="1" stopColor="#725CFF" />
        </linearGradient>
      </defs>
      <path
        d="M16 2.75c6.62 0 12 5.38 12 12 0 7.83-6.7 14.3-14.58 14.3-5.2 0-9.42-3.28-9.42-7.33 0-3.37 2.72-6.08 6.08-6.08h4.2a4.19 4.19 0 0 0 4.18-4.18c0-2.67-2.17-4.83-4.84-4.83-3.42 0-6.2 2.77-6.2 6.2"
        fill="none"
        stroke="url(#liquidify-mark-a)"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <circle cx="21.9" cy="20.9" r="4.1" fill="url(#liquidify-mark-a)" fillOpacity=".82" />
      <path d="M20.2 19.2c1.4-1.15 3.08-.82 4 .2" fill="none" stroke="#fff" strokeWidth="1.15" strokeLinecap="round" opacity=".78" />
    </svg>
  )
}
