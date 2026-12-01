export function renderFigure({ theme, width, height }) {
  const dark = theme === "dark";
  const compact = width < 480;
  const background = dark ? "#1b232c" : "#edf2f5";
  const panel = dark ? "#273542" : "#fff";
  const ink = dark ? "#f5f8fa" : "#172735";
  const accent = dark ? "#aad8f8" : "#305f79";
  const panelWidth = compact ? width - 24 : (width - 36) / 2;
  const focusX = compact ? 12 : panelWidth + 24;
  const focusY = compact ? 166 : 12;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <title>How a named group relates to its keyboard stops</title>
    <desc>Delivery updates groups two checkboxes. Tab visits By email and then By text message.</desc>
    <rect width="${width}" height="${height}" rx="12" fill="${background}"/>
    <g font-family="system-ui, sans-serif" fill="${ink}">
      <g transform="translate(12 12)">
        <rect width="${panelWidth}" height="146" rx="8" fill="${panel}"/>
        <text x="16" y="29" fill="${accent}" font-weight="600" font-size="16">Group structure</text>
        <text x="16" y="65" font-weight="600" font-size="17">Delivery updates</text>
        <path d="M24 76 V118 H38 M24 90 H38" fill="none" stroke="${accent}" stroke-width="2"/>
        <text x="46" y="96" font-size="16">By email</text>
        <text x="46" y="124" font-size="16">By text message</text>
      </g>
      <g transform="translate(${focusX} ${focusY})">
        <rect width="${panelWidth}" height="146" rx="8" fill="${panel}"/>
        <text x="16" y="29" fill="${accent}" font-weight="600" font-size="16">Keyboard focus</text>
        <text x="16" y="71" fill="${accent}" font-size="15" font-weight="600">Tab 1</text>
        <text x="74" y="71" font-size="16">By email</text>
        <path d="M32 80 V96 M28 92 L32 96 L36 92" fill="none" stroke="${accent}" stroke-width="2"/>
        <text x="16" y="124" fill="${accent}" font-size="15" font-weight="600">Tab 2</text>
        <text x="74" y="124" font-size="16">By text message</text>
      </g>
    </g>
  </svg>`;
}
