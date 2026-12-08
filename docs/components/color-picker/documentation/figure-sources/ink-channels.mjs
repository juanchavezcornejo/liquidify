export function renderFigure({ theme, width, height }) {
  const dark = theme === "dark"
  const compact = width < 400
  const foreground = "#32270a"
  const colors = dark ? ["#ccb62b", "#cca300", "#cc9600"] : ["#ffe853", "#ffd426", "#ffc526"]
  const line = "#715415"
  const ink = "#22668c80"
  const start = compact ? 22 : 58
  const body = compact ? 16 : 18
  const samples = [
    { label: "White paper", color: "#ffffff" },
    { label: "Dark paper", color: "#162733" },
  ]
  const cardWidth = compact ? (width - 64) / 2 : 133

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <title>How to read an eight-digit ink color</title>
    <desc>The first six digits give the red, green and blue channels. The final 80 sets about half opacity. The same ink mixes with white and dark paper.</desc>
    <defs><linearGradient id="background" gradientUnits="userSpaceOnUse" x2="${width}" y2="${height}">
      <stop offset="0" stop-color="${colors[0]}"/><stop offset=".5" stop-color="${colors[1]}"/><stop offset="1" stop-color="${colors[2]}"/>
    </linearGradient></defs>
    <rect width="${width}" height="${height}" rx="12" fill="url(#background)"/>
    <g transform="translate(${start} ${compact ? 10 : 33})" fill="${foreground}" font-family="system-ui, sans-serif">
      <g font-family="monospace" font-size="29" font-weight="600">
        <text x="0" y="39" textLength="126" lengthAdjust="spacingAndGlyphs">#22668c</text>
        <text x="127" y="39" textLength="36" lengthAdjust="spacingAndGlyphs">80</text>
      </g>
      <g fill="none" stroke="${line}" stroke-width="2">
        <path d="M18 47 v6 h108 v-6 M128 47 v6 h36 v-6 M146 53 v31"/>
      </g>
      <g font-size="${body}">
        <text x="16" y="77">RGB channels</text>
        <text x="128" y="106">≈ 50% opacity</text>
      </g>
    </g>
    <g transform="translate(${compact ? 22 : 328} ${compact ? 140 : 52})" font-family="system-ui, sans-serif" font-size="${body}" fill="${foreground}">
      ${samples.map(({label,color}, index) => {
        const x = index * (cardWidth + 16)
        return `<rect x="${x}" width="${cardWidth}" height="54" rx="5" fill="${color}" stroke="${line}"/>
          <rect x="${x + 12}" y="14" width="${cardWidth - 24}" height="26" rx="3" fill="${ink}"/>
          <text x="${x}" y="79">${label}</text>`
      }).join("")}
    </g>
  </svg>`
}
