import { NavigationSplitView } from "@liquidify/react/navigation-split-view"
import "@liquidify/react/styles.css"
export function SettingsLayout() {
  return (
    <NavigationSplitView title="Settings" navigation={<a href="#profile">Profile</a>}>
      <section id="profile">
        <h1>Profile</h1>
        <p>Manage your profile.</p>
      </section>
    </NavigationSplitView>
  )
}
