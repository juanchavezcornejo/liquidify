import { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Button,
  Theme,
  Panel,
  Text,
  Toggle,
  SegmentedControl,
  Slider,
} from "@liquidify/react";
import { GlassPrimitive } from "@liquidify/glass";
import { stepSpring } from "@liquidify/motion";
import "@liquidify/react/styles.css";
import "./showcases.css";

function Preferences() {
  const [saved, save] = useState(false);
  const label = saved ? "Saved" : "Save";
  return (
    <Panel material="regular">
      <div className="stack">
        <div className="line">
          <Text weight="bold" variant="title2">
            Notifications
          </Text>
          <Button
            aria-label={label}
            onClick={() => save(true)}
            variant="borderedProminent"
          >
            {label}
          </Button>
        </div>
        <SegmentedControl aria-label="Notifications" defaultValue="Personal">
          {["Personal", "Work"].map((v) => (
            <SegmentedControl.Item value={v} key={v}>
              {v}
            </SegmentedControl.Item>
          ))}
        </SegmentedControl>
        {["Messages", "Calendar", "Daily summary"].map((v, i) => (
          <div className="line" key={v}>
            <Text>{v}</Text>
            <Toggle
              aria-label={v}
              defaultChecked={i !== 2}
              onChange={() => save(false)}
            />
          </div>
        ))}
      </div>
    </Panel>
  );
}

function Surfaces() {
  return (
    <div className="samples">
      {["clear", "regular", "frosted"].map((v) => (
        <GlassPrimitive as="section" aria-label={v} key={v} material={v}>
          <div className="sample">
            <small>{v}</small>
            <strong>River trail</strong>
            <span>4 km · 55 min</span>
          </div>
        </GlassPrimitive>
      ))}
    </div>
  );
}

function Palette() {
  const colors = ["pink", "orange", "mint", "teal", "blue", "indigo", "purple"];
  return (
    <section className="card stack">
      <div className="line">
        <strong>System colors</strong>
        <code>CSS</code>
      </div>
      <div className="swatches">
        {colors.map((c) => (
          <div
            key={c}
            style={{
              backgroundColor: `light-dark(var(--lq-color-system-${c}-default-light), var(--lq-color-system-${c}-default-dark))`,
            }}
          />
        ))}
      </div>
      <div className="line">
        <span>Padding</span>
        <code>--lq-space-16</code>
      </div>
      <div className="line">
        <span>Corner radius</span>
        <code>--lq-radius-14</code>
      </div>
    </section>
  );
}

function Spring() {
  const [damping, set] = useState(12);
  let state = { value: 0, velocity: 0 };
  const points = Array.from({ length: 61 }, (_, i) => {
    const point = [i * 8, 114 - state.value * 80];
    state = stepSpring(state, 1, 1 / 60, { stiffness: 240, damping });
    return point.join(",");
  }).join(" ");
  return (
    <section className="card stack">
      <div className="line">
        <strong>Spring response</strong>
        <code>1 s</code>
      </div>
      <svg
        viewBox="-4 0 488 122"
        role="img"
        aria-label="Position over one second"
      >
        <path
          d="M0 34H480"
          stroke="currentColor"
          opacity=".3"
          strokeDasharray="4 6"
          strokeWidth="2"
        />
        <polyline
          points={points}
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <div className="line">
        <span>Damping</span>
        <Slider
          aria-label="Damping"
          min={1}
          max={40}
          step={1}
          value={damping}
          onChange={set}
        />
        <code>{damping}</code>
      </div>
    </section>
  );
}

function Result() {
  const { name, importPath, variants } = window.buttonMetadata;
  return (
    <section className="card stack">
      <div className="line">
        <code>get_component</code>
        <small>Liquidify MCP</small>
      </div>
      <div className="line">
        <strong>{name}</strong>
        <code>{importPath}</code>
      </div>
      <div className="chips">
        {variants.map((v) => (
          <code key={v}>{v}</code>
        ))}
      </div>
    </section>
  );
}
const demos = {
  react: Preferences,
  glass: Surfaces,
  tokens: Palette,
  motion: Spring,
  mcp: Result,
};
const Demo = demos[document.body.id];
createRoot(document.getElementById("root")).render(
  <Theme type="system">
    <main>
      <Demo />
    </main>
  </Theme>,
);
