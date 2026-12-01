export function renderFigure({ theme, width, height }) {
  const dark = theme === "dark"
  const background = dark ? "#18202a" : "#f7f9fc"
  const text = dark ? "#f1f4f9" : "#19212c"
  const literal = dark ? "#a8d7ff" : "#174e79"
  const punctuation = dark ? "#ffca9e" : "#804320"
  const x = (width - 242) / 2
  const widthOfCharacter = 12
  const literalStart = 5 * widthOfCharacter
  const literalEnd = 16 * widthOfCharacter

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <title>Where the code fragment ends</title>
    <desc>The identifier config.port includes its internal dot. The full stop that ends the sentence is outside the code fragment.</desc>
    <rect width="${width}" height="${height}" rx="12" fill="${background}"/>
    <g transform="translate(${x} 0)" font-family="system-ui, sans-serif">
      <text x="${literalStart}" y="34" font-size="16" font-weight="600" fill="${literal}">Code fragment</text>
      <path d="M ${literalStart} 64 v -13 h ${literalEnd - literalStart} v 13" fill="none" stroke="${literal}" stroke-width="2"/>
      <g y="0" font-family="monospace" font-size="20">
        <text x="0" y="92" textLength="48" lengthAdjust="spacingAndGlyphs" fill="${text}">Read</text>
        <text x="${literalStart}" y="92" textLength="${literalEnd - literalStart}" lengthAdjust="spacingAndGlyphs" font-weight="bold" fill="${literal}">config.port</text>
        <text x="${literalEnd}" y="92" textLength="12" lengthAdjust="spacingAndGlyphs" fill="${punctuation}">.</text>
      </g>
      <path d="M ${literalEnd + 6} 100 v 15 h -25" fill="none" stroke="${punctuation}" stroke-width="2"/>
      <text x="${literalEnd + 6}" y="142" text-anchor="end" font-size="15" fill="${punctuation}">Sentence punctuation</text>
    </g>
  </svg>`
}
