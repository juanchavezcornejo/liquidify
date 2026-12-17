import { createRoot } from "react-dom/client";
import {
  Button,
  Icon,
  Panel,
  SegmentedControl,
  Slider,
  Text,
  Theme,
  Toggle,
} from "@liquidify/react";
import "@liquidify/react/styles.css";
import "./editor.css";

function Landscape() {
  return (
    <svg aria-hidden="true" viewBox="0 0 960 400" className="landscape">
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#667be1" />
          <stop offset=".34" stopColor="#efa1b8" />
          <stop offset=".53" stopColor="#ffcf9d" />
          <stop offset="1" stopColor="#ff774b" />
        </linearGradient>
        <radialGradient id="glow">
          <stop stopColor="#ffdc82" />
          <stop offset="1" stopColor="#ff9669" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="lake" x2=".35" y2="1">
          <stop stopColor="#ffbd85" />
          <stop offset=".36" stopColor="#f68595" />
          <stop offset="1" stopColor="#5948a2" />
        </linearGradient>
      </defs>
      <path fill="url(#sky)" d="M0 0H960V400H0Z" />
      <circle fill="url(#glow)" cx="328" cy="147" r="218" />
      <circle fill="#fffae2" cx="328" cy="147" r="44" />
      <path
        fill="#e38084"
        d="M0 161Q85 98 172 165T339 210C420 173 460 114 541 156S790 205 960 78V400H0Z"
      />
      <path
        fill="#ae5998"
        d="M960 76C750 236 665 76 488 181S282 190 120 249H960Z"
      />
      <path fill="url(#lake)" d="M0 235H960V400H0Z" />
      <path
        fill="#744191"
        d="M0 100C112 112 116 196 232 211Q311 226 344 241H0Z"
      />
      <path fill="#472e80" d="M0 147C120 189 124 232 268 260L0 303Z" />
      <path
        fill="#322372"
        d="M960 94C830 144 803 98 668 174S490 225 402 252L960 290Z"
      />
      <path
        fill="#211c57"
        d="M960 164C707 143 724 262 498 315L410 340Q513 339 610 353L960 394Z"
      />
      <path
        fill="#191747"
        d="M0 213C163 265 139 304 359 334Q423 343 492 400H0Z"
      />
      <path fill="#131333" d="M0 256Q85 313 167 340T299 400H0Z" />
      {Array.from({ length: 36 }, (_, i) => (
        <ellipse
          key={i}
          cx={328 + Math.sin(i * 43) * 29}
          cy={238 + i * 2.5}
          rx={4 + Math.cos(i * 13) * 4 + (36 - i) * 0.6}
          ry=".75"
          fill="#ffefb4"
          opacity={0.92 - i / 40}
        />
      ))}
    </svg>
  );
}

function Adjustment({ label, value }) {
  return (
    <div>
      <Text weight="medium">{label}</Text>
      <div className="row">
        <Slider aria-label={label} defaultValue={value / 100} />
        <Text>{value}%</Text>
      </div>
    </div>
  );
}

function Editor() {
  return (
    <Theme type="system">
      <div className="editor">
        <Landscape />
        <div className="tools">
          <Button
            aria-label="Previous photo"
            variant="glassProminent"
            tint="gray"
            leadingIcon={<Icon name="chevron-left" />}
          />
          <Button
            aria-label="Next photo"
            variant="glassProminent"
            tint="gray"
            leadingIcon={<Icon name="chevron-right" />}
          />
        </div>
        <div className="controls">
          <Panel material="regular">
            <div className="controls-body">
              <div className="row">
                <Text variant="title2" weight="bold">
                  Adjustments
                </Text>
                <Button aria-label="Done" variant="glassProminent">
                  Done
                </Button>
              </div>
              <SegmentedControl aria-label="Adjustments" defaultValue="Light">
                {["Light", "Color", "Detail"].map((label) => (
                  <SegmentedControl.Item key={label} value={label}>
                    {label}
                  </SegmentedControl.Item>
                ))}
              </SegmentedControl>
              <Adjustment label="Exposure" value={68} />
              <Adjustment label="Contrast" value={32} />
              <div className="row">
                <Text weight="medium">Auto enhance</Text>
                <Toggle aria-label="Auto enhance" defaultChecked />
              </div>
            </div>
          </Panel>
        </div>
      </div>
    </Theme>
  );
}
createRoot(document.getElementById("root")).render(<Editor />);
