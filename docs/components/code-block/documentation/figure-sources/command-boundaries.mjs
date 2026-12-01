export function renderFigure({ theme, width, height }) {
  const dark = theme === "dark"
  const background = dark ? "#17222e" : "#f5f8fb"
  const primary = dark ? "#f0f5fb" : "#182a39"
  const word = dark ? "#a3d9ff" : "#125578"
  const symbol = dark ? "#ffd29b" : "#75451a"
  const offset = (width - 262) / 2

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <title>Whitespace between and after shell tokens</title>
    <desc>The command pnpm and option --version are separated by a space. A line feed follows the option. All four parts belong to the source string.</desc>
    <rect width="${width}" height="${height}" rx="12" fill="${background}"/>
    <g transform="translate(${offset} 0)" font-family="system-ui, sans-serif">
      <g fill="${primary}" font-size="15" font-weight="600">
        <text x="28" y="34" text-anchor="middle">Command</text>
        <text x="160" y="34" text-anchor="middle">Option</text>
      </g>
      <g fill="none" stroke="${word}" stroke-width="2">
        <path d="M 0 60 v -12 h 56 v 12"/>
        <path d="M 96 60 v -12 h 126 v 12"/>
      </g>
      <g fill="${word}" font-family="monospace" font-size="22" font-weight="600">
        <text x="0" y="91" textLength="56" lengthAdjust="spacingAndGlyphs">pnpm</text>
        <text x="96" y="91" textLength="126" lengthAdjust="spacingAndGlyphs">--version</text>
      </g>
      <g fill="none" stroke="${symbol}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M 69 85 v 6 h 14 v -6"/>
        <path d="M 253 77 v 8 h -15 l 5 -5 m -5 5 l 5 5"/>
        <path d="M 76 101 v 15"/>
        <path d="M 246 101 v 15"/>
      </g>
      <g fill="${symbol}" font-size="15">
        <text x="76" y="140" text-anchor="middle">Space</text>
        <text x="258" y="140" text-anchor="end">Line feed</text>
      </g>
    </g>
  </svg>`
}
