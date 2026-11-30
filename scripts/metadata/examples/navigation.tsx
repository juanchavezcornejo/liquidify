import { NavigationSplitView } from "@liquidify/react/navigation-split-view"
import "@liquidify/react/styles.css"
export function SettingsLayout() {
  return (
    <NavigationSplitView skipLinkLabel={"Skip to content"} backLabel={"Back"} compactSidebarLabel={"Navigation"} compactSidebarCloseLabel={"Close navigation"} sidebarToggleLabels={{show:"Show sidebar",hide:"Hide sidebar"}} compactNavigation={{label:"Navigation",expandLabel:"Expand navigation"}} title="Settings" navigation={<a href="#profile">Profile</a>}>
      <section id="profile">
        <h1>Profile</h1>
        <p>Manage your profile.</p>
      </section>
    </NavigationSplitView>
  )
}
