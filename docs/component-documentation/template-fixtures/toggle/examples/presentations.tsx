import { useState } from "react";
import { Toggle } from "@liquidify/react/toggle";
import "@liquidify/react/styles.css";
import "./layout.css";

export default function TogglePresentations() {
  const [email, setEmail] = useState(false);
  const [favorite, setFavorite] = useState(false);

  return (
    <div data-doc-example className="toggle-example">
      <div className="toggle-example-row">
        <span>checkbox · small · accent</span>
        <Toggle variant="checkbox" size="small" tint="accent" checked={email} onChange={setEmail}>
          Email updates
        </Toggle>
      </div>
      <div className="toggle-example-row">
        <span>button · regular · blue</span>
        <Toggle variant="button" size="regular" tint="blue" checked={favorite} onChange={setFavorite}>
          Favorite
        </Toggle>
      </div>
      <div className="toggle-example-row">
        <span>checkbox · disabled</span>
        <Toggle variant="checkbox" checked={false} disabled>
          Team alerts
        </Toggle>
      </div>
      <p>Team alerts are unavailable until you join a team.</p>
    </div>
  );
}
