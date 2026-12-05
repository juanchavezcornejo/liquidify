import { Text } from "@liquidify/react/text";
import { Icon } from "@liquidify/react/icon";
import "@liquidify/react/styles.css";
import "./examples.css";

export default function FavoriteArticle() {
  return (
    <div data-doc-example className="icon-example icon-row">
      <Text variant="inherit" color="inherit">Night trains of Europe</Text>
      <Icon name="bookmark" aria-label="Favorite" size="regular" />
    </div>
  );
}
