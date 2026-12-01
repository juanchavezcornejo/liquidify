import { SegmentedControl } from "@liquidify/react";
import "@liquidify/react/styles.css";

export default function App() {
  return (
    <main>
      <SegmentedControl aria-label="View" value="grid" onChange={() => {}}><SegmentedControl.Item value="grid">Grid</SegmentedControl.Item><SegmentedControl.Item value="list">List</SegmentedControl.Item></SegmentedControl>
    </main>
  );
}
