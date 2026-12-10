"use client";

import { useState } from "react";
import { Button } from "@liquidify/react/button";
import { Icon } from "@liquidify/react/icon";
import { Label } from "@liquidify/react/label";
import { Text } from "@liquidify/react/text";
import "@liquidify/react/styles.css";
import "./examples.css";

export default function SaveArticle() {
  const [saved, setSaved] = useState(false);
  const action = "Save Coast by rail";

  return (
    <div data-doc-example className="collection-example collection-stack">
      <Text as="strong" weight="semibold">Coast by rail</Text>
      <div className="collection-actions">
        <Button
          type="button"
          aria-label={action}
          aria-pressed={saved}
          variant="bordered"
          onClick={() => setSaved((previous) => !previous)}
        >
          <Label title={action} icon={<Icon name="bookmark" size="regular" />} variant="iconOnly" />
        </Button>
        <Text variant="inherit" color="inherit">{saved ? "In your reading list" : "Outside your reading list"}</Text>
      </div>
    </div>
  );
}
