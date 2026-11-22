import { useId, useState } from "react";
import { Toggle } from "@liquidify/react/toggle";
import "@liquidify/react/styles.css";
import "./layout.css";

export default function ControlledToggle() {
  const [notifications, setNotifications] = useState(false);
  const labelId = useId();

  return (
    <div data-doc-example className="toggle-example">
      <div className="toggle-example-row">
        <span id={labelId}>Notifications</span>
        <Toggle
          aria-labelledby={labelId}
          checked={notifications}
          onChange={setNotifications}
        />
      </div>
      <p>Notifications are {notifications ? "on" : "off"} in this example.</p>
      <p>This local state resets when the example reloads.</p>
    </div>
  );
}
