export function renderFigure({ theme, width, height }) {
  const compact = width < 430;
  const dark = theme === "dark";
  const ink = dark ? "#f2f3f5" : "#162d3e";
  const muted = dark ? "#c0d0db" : "#384f61";
  const paper = dark ? "#11232c" : "#f0f6f6";
  const card = dark ? "#1b343e" : "#ffffff";
  const accent = dark ? "#81e1d5" : "#12675d";
  const edge = dark ? "#41646b" : "#a5c2bf";

  function text(x, y, words, color, size, weight = 450) {
    return `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="${weight}">${words}</text>`;
  }

  function path(y, input, sample, output, detail) {
    const cardHeight = compact ? 126 : 82;
    const resultX = compact ? 44 : 307;
    const resultY = compact ? y + 86 : y + 33;
    const arrow = compact
      ? `M29 ${y+58}v22h8m-5 -5 5 5 -5 5`
      : `M235 ${y+41}h49m-6 -6 6 6 -6 6`;
    return `<rect x="10" y="${y}" width="${width-20}" height="${cardHeight}" rx="8" fill="${card}" stroke="${edge}"/>
      ${text(24, y+29, input, accent, 16, 650)}
      ${text(24, y+52, sample, muted, 15)}
      <path d="${arrow}" fill="none" stroke="${accent}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      ${text(resultX, resultY, output, ink, 16, 650)}
      ${text(resultX, resultY+23, detail, muted, 15)}`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <title>Two paths through the trailing slot</title>
    <desc>A string or number is rendered with Liquidify Text and accepts valueProps. A time element is preserved with its dateTime attribute.</desc>
    <rect width="${width}" height="${height}" rx="12" fill="${paper}"/>
    <g font-family="system-ui, sans-serif">
      ${path(10, "String or number", "2.4.0 or 3", "Liquidify Text", "valueProps sets the typography")}
      ${path(compact ? 145 : 101, "A React element", "&lt;time dateTime=…&gt;", "Your time element", "dateTime stays in the markup")}
    </g>
  </svg>`;
}
