import { Button, ExpandableBarRegion } from "@liquidify/react"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function LocalizedTrigger() {
  return (
    <div data-doc-example className="expandable-example" lang="es">
      <p id="localized-help">Las acciones permanecen abiertas hasta que decidas cerrarlas.</p>
      <div className="disclosure-stage">
        <ExpandableBarRegion
          label="Mi Área"
          actionLabels={{ expand: "Abrir Mi Área", close: "Cerrar Mi Área" }}
          trigger={(props) => <Button loadingLabel="Loading" {...props} variant="plain" aria-describedby="localized-help" />}
          items={[
            {
              id: "finish",
              content: ({ close }) => (
                <Button aria-label="Terminar" onClick={close}>
                  Terminar
                </Button>
              ),
            },
          ]}
        />
      </div>
    </div>
  )
}
