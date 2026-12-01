import { Icon } from "@liquidify/react/icon";
import { Label } from "@liquidify/react/label";
import "@liquidify/react/styles.css";
import "./examples.css";

export default function Favorites() {
  return (
    <div data-doc-example className="collection-example">
      <Label title="Favorites" icon={<Icon name="bookmark" size="regular" />} />
    </div>
  );
}
