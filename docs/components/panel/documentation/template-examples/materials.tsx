import { Material, type GlassMaterial } from "@liquidify/glass";
import { Heading, Panel, SegmentedControl, Text } from "@liquidify/react";
import { useState } from "react";
import "@liquidify/react/styles.css";
import "./layout.css";

const materials = ["regular", "clear", "frosted"] as const;

export default function App() {
  const [material, setMaterial] = useState<GlassMaterial>("regular");

  return (
    <div data-doc-example="panel" className="panel-demo">
      <SegmentedControl
        aria-label="Workspace material"
        value={material}
        onChange={(value) => {
          const next = materials.find((candidate) => candidate === value);
          if (next) setMaterial(next);
        }}
      >
        {materials.map((value) => (
          <SegmentedControl.Item key={value} value={value}>
            {value}
          </SegmentedControl.Item>
        ))}
      </SegmentedControl>
      <Material default={material}>
        <div className="panel-samples">
          <Panel
            label={
              <Heading as="h2" variant="subsection">
                Workspace tools
              </Heading>
            }
          >
            <Text>Uses the workspace material: {material}.</Text>
          </Panel>
          <Panel
            label={
              <Heading as="h2" variant="subsection">
                Proofing tools
              </Heading>
            }
            material="frosted"
          >
            <Text>Keeps its own frosted material.</Text>
          </Panel>
        </div>
      </Material>
    </div>
  );
}
