import { EmptyState } from "@liquidify/react/empty-state";
import { Icon } from "@liquidify/react/icon";
import "@liquidify/tokens/variables.css";
import "./preview.css";

export default function App() {
  return (
    <main data-doc-example>
      <EmptyState
        title="No bookmarks yet"
        icon={<Icon name="bookmark" />}
        description="Pages you bookmark will appear here."
      />
    </main>
  );
}
