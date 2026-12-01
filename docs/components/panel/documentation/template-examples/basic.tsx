import { Panel, Text, Toggle } from "@liquidify/react";
import { useState } from "react";
import "@liquidify/react/styles.css";
import "./layout.css";

export default function App() {
  const [fileName, setFileName] = useState(true);
  const [captureTime, setCaptureTime] = useState(false);
  const caption = [fileName && "Tide pool.jpg", captureTime && "07:42"]
    .filter(Boolean)
    .join(" · ");

  return (
    <div data-doc-example="panel" className="panel-demo">
      <Panel label="Contact sheet captions" labelProps={{ color: "primary" }}>
        <div className="panel-options">
          <Toggle variant="checkbox" checked={fileName} onChange={setFileName}>
            File name
          </Toggle>
          <Toggle
            variant="checkbox"
            checked={captureTime}
            onChange={setCaptureTime}
          >
            Capture time
          </Toggle>
        </div>
      </Panel>
      <Text as="p" variant="callout">
        Sample caption: {caption || "Hidden"}
      </Text>
    </div>
  );
}
