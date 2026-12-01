export function renderFigure({ theme, width, height }) {
  const dark = theme === "dark"
  const background = dark ? "#171c20" : "#fafaf7"
  const ink = dark ? "#f2f4ed" : "#1b272c"
  const muted = dark ? "#bdc7cc" : "#51616a"
  const track = dark ? "#333f47" : "#e0e5e8"
  const side = dark ? "#596a76" : "#afbfc9"
  const center = dark ? "#b2dfce" : "#16644e"
  const centerInk = dark ? "#173d31" : "#ffffff"
  const inset = width < 400 ? 16 : 28
  const span = width - 2 * inset
  const left = Math.round(span * 0.25)
  const right = Math.round(span * 0.12)
  const natural = Math.round(span * 0.26)
  const gap = width < 400 ? 5 : 9
  const row = (y, grow) => {
    const x = grow ? left + gap : (span - natural) / 2
    const size = grow ? span - left - right - 2 * gap : natural
    const blocks = [[0, left, side], [x, size, center], [span - right, right, side]]
    return `<g transform="translate(${inset} ${y})">
      <rect width="${span}" height="36" rx="4" fill="${track}"/>
      ${blocks.map(([x,w,fill]) => `<rect x="${x}" width="${w}" height="36" rx="4" fill="${fill}"/>`).join("")}
      <text x="${x + size / 2}" y="23" text-anchor="middle" fill="${centerInk}" font-size="14" font-weight="600">center</text>
    </g>`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <title>BarLayout center sizing with unequal side controls</title>
    <desc>The same side controls occupy the physical edges in both rows. A natural-width center sits at the midpoint of the bar. A growing center occupies the space between those controls.</desc>
    <rect width="${width}" height="${height}" rx="12" fill="${background}"/>
    <g font-family="system-ui, sans-serif" fill="${ink}">
      <text x="${inset}" y="29" font-size="17" font-weight="650">Natural-width center</text>
      ${row(40, false)}
      <text x="${inset}" y="109" font-size="17" font-weight="650">Growing center</text>
      ${row(120, true)}
      <text x="${inset}" y="185" fill="${muted}" font-size="13">Wider left control</text>
      <text x="${width - inset}" y="185" text-anchor="end" fill="${muted}" font-size="13">Narrower right control</text>
    </g>
  </svg>`
}
