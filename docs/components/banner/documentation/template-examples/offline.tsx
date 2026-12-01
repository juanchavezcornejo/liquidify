import { Banner } from "@liquidify/react/banner"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function OfflineMaps() {
  return (
    <div className="map-notice-example" data-doc-example>
      <Banner
        title="Two maps are available offline"
        message="You can open these maps while traveling without a connection."
        items={["Harbor footpaths", "North ridge trail"]}
        status="info"
        live={false}
        dismissible={false}
      />
    </div>
  )
}
