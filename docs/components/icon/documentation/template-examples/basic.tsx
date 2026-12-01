import { Icon } from "@liquidify/react/icon";
import "@liquidify/react/styles.css";
import "./examples.css";

export default function FavoriteArticle() {
  return (
    <div data-doc-example className="icon-example icon-row">
      <span>Night trains of Europe</span>
      <Icon name="bookmark" aria-label="Favorite" size="regular" />
    </div>
  );
}
