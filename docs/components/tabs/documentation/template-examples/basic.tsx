import { Icon, Tabs } from "@liquidify/react";
import "@liquidify/react/styles.css";

export default function App() {
  return (
    <main>
      <Tabs aria-label="Account sections" defaultValue="profile">
        <Tabs.Item value="profile" label="Profile" icon={<Icon name="person" />}>
          Profile settings
        </Tabs.Item>
        <Tabs.Item value="security" label="Security" icon={<Icon name="shield" />}>
          Security settings
        </Tabs.Item>
      </Tabs>
    </main>
  );
}
