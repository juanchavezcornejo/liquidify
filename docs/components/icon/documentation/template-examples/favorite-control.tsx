"use client";

import { useState } from "react";
import { Button } from "@liquidify/react/button";
import { Icon } from "@liquidify/react/icon";
import "@liquidify/react/styles.css";
import "./examples.css";

export default function FavoriteControl() {
  const [favorite, setFavorite] = useState(false);

  return (
    <div data-doc-example className="icon-example icon-stack">
      <span>Night trains of Europe</span>
      <div className="icon-row">
        <Button
          type="button"
          variant="bordered"
          aria-label="Favorite Night trains of Europe"
          aria-pressed={favorite}
          onClick={() => setFavorite((previous) => !previous)}
          leadingIcon={<Icon name="bookmark" />}
        />
        <span>{favorite ? "In favorites" : "Outside favorites"}</span>
      </div>
    </div>
  );
}
